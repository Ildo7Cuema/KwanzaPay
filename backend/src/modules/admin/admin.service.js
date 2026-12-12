import { getSupabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../middlewares/errorHandler.js';

function getAdminOrThrow() {
  const admin = getSupabaseAdmin();
  if (!admin) {
    throw new AppError('Supabase não configurado.', 503, 'SUPABASE_UNAVAILABLE');
  }
  return admin;
}

export async function getAdminOverview() {
  const admin = getAdminOrThrow();

  const [profiles, merchants, applications, fee] = await Promise.all([
    admin.from('profiles').select('id', { count: 'exact', head: true }),
    admin.from('merchants').select('id', { count: 'exact', head: true }),
    admin.from('applications').select('id', { count: 'exact', head: true }).neq('status', 'deleted'),
    admin.from('fee_configs').select('*').eq('code', 'platform_default').maybeSingle(),
  ]);

  return {
    users_total: profiles.count ?? 0,
    merchants_total: merchants.count ?? 0,
    applications_total: applications.count ?? 0,
    fee_config: fee.data || null,
  };
}

export async function listUsers() {
  const admin = getAdminOrThrow();

  const { data: profiles, error } = await admin
    .from('profiles')
    .select('id, full_name, phone, locale, is_active, created_at, updated_at')
    .order('created_at', { ascending: false });

  if (error) {
    throw new AppError(error.message, 500, 'USER_LIST_FAILED');
  }

  const { data: userRoles, error: rolesError } = await admin
    .from('user_roles')
    .select('user_id, roles(code, name)');

  if (rolesError) {
    throw new AppError(rolesError.message, 500, 'ROLE_LIST_FAILED');
  }

  const { data: authUsers, error: authError } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });

  if (authError) {
    throw new AppError(authError.message, 500, 'AUTH_USER_LIST_FAILED');
  }

  const emailById = new Map((authUsers.users || []).map((user) => [user.id, user.email]));

  const rolesByUser = new Map();
  for (const row of userRoles || []) {
    const list = rolesByUser.get(row.user_id) || [];
    if (row.roles) list.push(row.roles);
    rolesByUser.set(row.user_id, list);
  }

  return (profiles || []).map((profile) => ({
    ...profile,
    email: emailById.get(profile.id) || null,
    roles: rolesByUser.get(profile.id) || [],
    primary_role: rolesByUser.get(profile.id)?.[0]?.code || 'developer',
  }));
}

export async function updateUser(userId, payload, actorId) {
  const admin = getAdminOrThrow();

  if (payload.is_active !== undefined) {
    const { error } = await admin
      .from('profiles')
      .update({
        is_active: payload.is_active,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (error) {
      throw new AppError(error.message, 500, 'USER_UPDATE_FAILED');
    }
  }

  if (payload.role) {
    const allowed = new Set(['superadmin', 'admin', 'developer', 'merchant']);
    if (!allowed.has(payload.role)) {
      throw new AppError('Papel inválido.', 400, 'INVALID_ROLE');
    }

    if (payload.role === 'superadmin' && actorId === userId) {
      // permitido
    }

    const { data: roleRow, error: roleError } = await admin
      .from('roles')
      .select('id, code')
      .eq('code', payload.role)
      .maybeSingle();

    if (roleError || !roleRow) {
      throw new AppError('Papel não encontrado na base de dados.', 400, 'ROLE_NOT_FOUND');
    }

    await admin.from('user_roles').delete().eq('user_id', userId);

    const { error: assignError } = await admin.from('user_roles').insert({
      user_id: userId,
      role_id: roleRow.id,
    });

    if (assignError) {
      throw new AppError(assignError.message, 500, 'ROLE_ASSIGN_FAILED');
    }

    await admin.auth.admin.updateUserById(userId, {
      user_metadata: { role: payload.role },
      app_metadata: { kwanzapay_role: payload.role },
    });
  }

  const users = await listUsers();
  return users.find((user) => user.id === userId) || null;
}

export async function getFeeConfig() {
  const admin = getAdminOrThrow();
  const { data, error } = await admin
    .from('fee_configs')
    .select('*')
    .eq('code', 'platform_default')
    .maybeSingle();

  if (error) {
    throw new AppError(
      /relation .*fee_configs.* does not exist|Could not find the table/i.test(error.message)
        ? 'Execute database/migrations/003_superadmin_fees.sql no SQL Editor do Supabase.'
        : error.message,
      500,
      'FEE_CONFIG_LOOKUP_FAILED',
    );
  }

  return data;
}

export async function updateFeeConfig(payload, actorId) {
  const admin = getAdminOrThrow();

  const updates = {
    updated_at: new Date().toISOString(),
    updated_by: actorId || null,
  };

  if (payload.percent_fee !== undefined) updates.percent_fee = payload.percent_fee;
  if (payload.fixed_fee_aoa !== undefined) updates.fixed_fee_aoa = payload.fixed_fee_aoa;
  if (payload.min_fee_aoa !== undefined) updates.min_fee_aoa = payload.min_fee_aoa;
  if (payload.max_fee_aoa !== undefined) updates.max_fee_aoa = payload.max_fee_aoa;
  if (payload.notes !== undefined) updates.notes = payload.notes;
  if (payload.is_active !== undefined) updates.is_active = payload.is_active;
  if (payload.name !== undefined) updates.name = payload.name;

  const { data, error } = await admin
    .from('fee_configs')
    .update(updates)
    .eq('code', 'platform_default')
    .select('*')
    .maybeSingle();

  if (error) {
    throw new AppError(error.message, 500, 'FEE_CONFIG_UPDATE_FAILED');
  }

  if (!data) {
    throw new AppError(
      'Configuração de comissão não encontrada. Execute a migration 003_superadmin_fees.sql.',
      404,
      'FEE_CONFIG_NOT_FOUND',
    );
  }

  return data;
}
