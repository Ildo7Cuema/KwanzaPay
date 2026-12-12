import { getSupabaseAdmin, getSupabaseAnon } from '../../config/supabase.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { isSupabaseConfigured } from '../../config/env.js';

const PUBLIC_ROLE_CODES = new Set(['developer', 'merchant']);
const ALL_ROLE_CODES = new Set(['superadmin', 'admin', 'developer', 'merchant']);
const ROLE_PRIORITY = ['superadmin', 'admin', 'merchant', 'developer'];

async function resolveStoredRole(admin, userId) {
  const { data, error } = await admin
    .from('user_roles')
    .select('roles(code)')
    .eq('user_id', userId);

  if (error) {
    throw new AppError(error.message, 500, 'ROLE_LOOKUP_FAILED');
  }

  const codes = (data || []).map((row) => row.roles?.code).filter(Boolean);
  for (const code of ROLE_PRIORITY) {
    if (codes.includes(code)) return code;
  }
  return null;
}

async function assignRole(admin, userId, roleCode) {
  const { data: roleRow, error: roleError } = await admin
    .from('roles')
    .select('id, code')
    .eq('code', roleCode)
    .maybeSingle();

  if (roleError) {
    throw new AppError(roleError.message, 500, 'ROLE_LOOKUP_FAILED');
  }

  if (!roleRow) {
    return;
  }

  await admin.from('user_roles').upsert(
    { user_id: userId, role_id: roleRow.id },
    { onConflict: 'user_id,role_id' },
  );
}

export async function ensureUserWorkspace({ userId, email, fullName, role = 'developer' }) {
  const admin = getSupabaseAdmin();
  if (!admin) {
    throw new AppError('Supabase não configurado.', 503, 'SUPABASE_UNAVAILABLE');
  }

  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .upsert(
      {
        id: userId,
        full_name: fullName || email?.split('@')[0] || 'Utilizador',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    )
    .select('is_active')
    .maybeSingle();

  if (profileError) {
    const denied = /permission denied/i.test(profileError.message);
    throw new AppError(
      denied
        ? 'A base de dados ainda não tem permissões para registo. Execute database/migrations/002_grants_and_signup.sql no SQL Editor do Supabase.'
        : `Falha ao sincronizar perfil: ${profileError.message}`,
      500,
      denied ? 'SCHEMA_PERMISSIONS_MISSING' : 'PROFILE_SYNC_FAILED',
    );
  }

  if (profile && profile.is_active === false) {
    throw new AppError('Esta conta está suspensa. Contacte o suporte KwanzaPay.', 403, 'ACCOUNT_SUSPENDED');
  }

  let safeRole = await resolveStoredRole(admin, userId);

  if (!safeRole) {
    safeRole = PUBLIC_ROLE_CODES.has(role) ? role : 'developer';
    await assignRole(admin, userId, safeRole);
  } else if (PUBLIC_ROLE_CODES.has(role) && !ALL_ROLE_CODES.has(safeRole)) {
    await assignRole(admin, userId, role);
    safeRole = role;
  }

  // Toda conta de portal (developer, merchant, admin, superadmin) precisa de um
  // "comerciante" (workspace) para aplicações, pagamentos e planos.
  // Admin/superadmin usam o mesmo modelo para testar o produto; a Administração
  // da plataforma continua a ser a área de gestão global.
  let merchantId = null;

  const { data: memberships } = await admin
    .from('merchant_members')
    .select('merchant_id')
    .eq('user_id', userId)
    .limit(1);

  if (memberships?.length) {
    merchantId = memberships[0].merchant_id;
  } else {
    const tradeName =
      fullName ||
      email?.split('@')[0] ||
      (safeRole === 'superadmin' || safeRole === 'admin'
        ? 'Workspace plataforma'
        : 'Comerciante');

    const { data: merchant, error: merchantError } = await admin
      .from('merchants')
      .insert({
        legal_name: tradeName,
        trade_name: tradeName,
        email,
        // Freemium: activo com Starter grátis (ensureStarterSubscription)
        status: 'active',
      })
      .select('id')
      .single();

    if (merchantError) {
      throw new AppError(merchantError.message, 500, 'MERCHANT_CREATE_FAILED');
    }

    merchantId = merchant.id;

    await admin.from('merchant_members').insert({
      merchant_id: merchantId,
      user_id: userId,
      member_role: safeRole === 'developer' ? 'developer' : 'owner',
    });

    try {
      const { ensureStarterSubscription } = await import(
        '../subscriptions/subscriptions.service.js'
      );
      await ensureStarterSubscription(merchantId);
    } catch {
      // Migration 004/005 pode ainda não existir — login/status trata fallback.
    }
  }

  return { role: safeRole, merchantId };
}

/**
 * Resolve o merchant_id da conta; cria o workspace se ainda não existir.
 * Usado por aplicações, pagamentos e assinaturas.
 */
export async function resolveOrCreateMerchantId(user) {
  if (user?.merchantId) {
    return user.merchantId;
  }

  if (!user?.id) {
    throw new AppError(
      'Nenhum comerciante associado a esta conta. Complete o registo primeiro.',
      400,
      'MERCHANT_REQUIRED',
    );
  }

  const workspace = await ensureUserWorkspace({
    userId: user.id,
    email: user.email,
    fullName: user.full_name || user.email?.split('@')[0],
    role: user.role || 'developer',
  });

  if (!workspace.merchantId) {
    throw new AppError(
      'Nenhum comerciante associado a esta conta. Complete o registo primeiro.',
      400,
      'MERCHANT_REQUIRED',
    );
  }

  return workspace.merchantId;
}

export async function signUpWithPassword({ email, password, fullName, role }) {
  if (!isSupabaseConfigured) {
    throw new AppError('Supabase não configurado.', 503, 'SUPABASE_UNAVAILABLE');
  }

  const signupRole = PUBLIC_ROLE_CODES.has(role) ? role : 'developer';

  const admin = getSupabaseAdmin();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, role: signupRole },
    app_metadata: { kwanzapay_role: signupRole },
  });

  if (error) {
    throw new AppError(error.message, 400, 'SIGNUP_FAILED');
  }

  const workspace = await ensureUserWorkspace({
    userId: data.user.id,
    email,
    fullName,
    role: signupRole,
  });

  const anon = getSupabaseAnon();
  const { data: sessionData, error: loginError } = await anon.auth.signInWithPassword({
    email,
    password,
  });

  if (loginError) {
    throw new AppError(loginError.message, 400, 'LOGIN_FAILED');
  }

  return {
    access_token: sessionData.session.access_token,
    refresh_token: sessionData.session.refresh_token,
    expires_in: sessionData.session.expires_in,
    token_type: 'Bearer',
    user: {
      id: data.user.id,
      email,
      role: workspace.role,
      merchant_id: workspace.merchantId,
      full_name: fullName,
    },
  };
}

export async function signInWithPassword({ email, password, role }) {
  if (!isSupabaseConfigured) {
    throw new AppError('Supabase não configurado.', 503, 'SUPABASE_UNAVAILABLE');
  }

  const anon = getSupabaseAnon();
  const { data, error } = await anon.auth.signInWithPassword({ email, password });

  if (error) {
    throw new AppError('Email ou palavra-passe inválidos.', 401, 'INVALID_CREDENTIALS');
  }

  const workspace = await ensureUserWorkspace({
    userId: data.user.id,
    email: data.user.email,
    fullName: data.user.user_metadata?.full_name,
    role: role || data.user.user_metadata?.role || 'developer',
  });

  return {
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    expires_in: data.session.expires_in,
    token_type: 'Bearer',
    user: {
      id: data.user.id,
      email: data.user.email,
      role: workspace.role,
      merchant_id: workspace.merchantId,
      full_name: data.user.user_metadata?.full_name,
    },
  };
}

export async function getMe(user) {
  const admin = getSupabaseAdmin();
  if (!admin || !user?.id) {
    return user;
  }

  const { data: profile } = await admin
    .from('profiles')
    .select('full_name, phone, locale, is_active')
    .eq('id', user.id)
    .maybeSingle();

  const storedRole = await resolveStoredRole(admin, user.id);

  const { data: memberships } = await admin
    .from('merchant_members')
    .select('merchant_id, member_role, merchants(id, trade_name, legal_name, status)')
    .eq('user_id', user.id);

  let subscription = null;
  try {
    const { getSubscriptionStatusForUser } = await import(
      '../subscriptions/subscriptions.service.js'
    );
    subscription = await getSubscriptionStatusForUser({
      ...user,
      role: storedRole || user.role,
    });
  } catch {
    subscription = {
      required: true,
      has_active_subscription: false,
      bypass: false,
    };
  }

  return {
    ...user,
    role: storedRole || user.role,
    profile,
    merchants: memberships || [],
    subscription,
  };
}
