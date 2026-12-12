import jwt from 'jsonwebtoken';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { env, isSupabaseConfigured } from '../config/env.js';
import { getSupabaseAdmin } from '../config/supabase.js';
import { AppError } from './errorHandler.js';

const ROLE_PRIORITY = ['superadmin', 'admin', 'merchant', 'developer'];
let jwks;

async function attachDatabaseRole(user) {
  if (!user?.id || String(user.id).startsWith('dev-')) {
    return user;
  }

  const admin = getSupabaseAdmin();
  if (!admin) return user;

  const { data } = await admin
    .from('user_roles')
    .select('roles(code)')
    .eq('user_id', user.id);

  const codes = (data || []).map((row) => row.roles?.code).filter(Boolean);
  let role = user.role;
  for (const code of ROLE_PRIORITY) {
    if (codes.includes(code)) {
      role = code;
      break;
    }
  }

  let merchantId = user.merchantId || null;
  if (!merchantId) {
    const { data: membership } = await admin
      .from('merchant_members')
      .select('merchant_id')
      .eq('user_id', user.id)
      .limit(1)
      .maybeSingle();
    merchantId = membership?.merchant_id || null;
  }

  return { ...user, role, merchantId };
}

function getJwks() {
  if (!jwks && env.SUPABASE_JWKS_URL) {
    jwks = createRemoteJWKSet(new URL(env.SUPABASE_JWKS_URL));
  }
  return jwks;
}

async function verifySupabaseToken(token) {
  const keySet = getJwks();
  if (!keySet) {
    return null;
  }

  const { payload } = await jwtVerify(token, keySet, {
    issuer: `${env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1`,
    audience: 'authenticated',
  });

  return {
    id: payload.sub,
    email: payload.email,
    role: payload.app_metadata?.kwanzapay_role || payload.user_metadata?.role || 'developer',
    merchantId: payload.app_metadata?.merchant_id || payload.user_metadata?.merchant_id || null,
    provider: 'supabase',
  };
}

function verifyLocalToken(token) {
  const payload = jwt.verify(token, env.JWT_SECRET);
  return {
    id: payload.sub,
    email: payload.email,
    role: payload.role ?? 'developer',
    merchantId: payload.merchant_id ?? null,
    provider: 'local',
  };
}

/**
 * Autenticação de sessão do portal.
 * Aceita JWT do Supabase (JWKS) e, em desenvolvimento, JWT local.
 */
export async function requireAuth(req, _res, next) {
  const header = req.headers.authorization;

  if (!header?.startsWith('Bearer ')) {
    return next(new AppError('Autenticação necessária.', 401, 'UNAUTHORIZED'));
  }

  const token = header.slice(7);

  try {
    let user = null;

    if (isSupabaseConfigured && env.SUPABASE_JWKS_URL) {
      try {
        user = await verifySupabaseToken(token);
      } catch {
        // Fallback para JWT local em desenvolvimento
      }
    }

    if (!user) {
      user = verifyLocalToken(token);
    }

    req.user = await attachDatabaseRole(user);
    return next();
  } catch {
    return next(new AppError('Token inválido ou expirado.', 401, 'INVALID_TOKEN'));
  }
}

export function isPrivilegedAdmin(role) {
  return role === 'superadmin' || role === 'admin';
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Autenticação necessária.', 401, 'UNAUTHORIZED'));
    }

    if (req.user.role === 'superadmin') {
      return next();
    }

    if (!roles.includes(req.user.role)) {
      return next(new AppError('Sem permissão para esta operação.', 403, 'FORBIDDEN'));
    }

    return next();
  };
}

export function requireSuperAdmin(req, _res, next) {
  if (!req.user) {
    return next(new AppError('Autenticação necessária.', 401, 'UNAUTHORIZED'));
  }

  if (req.user.role !== 'superadmin' && req.user.role !== 'admin') {
    return next(new AppError('Apenas administradores podem aceder.', 403, 'FORBIDDEN'));
  }

  return next();
}

/**
 * Autenticação por API Key (prefixo sk_test_ / sk_live_).
 */
export function requireApiKey(req, _res, next) {
  const header = req.headers.authorization;

  if (!header?.startsWith('Bearer ')) {
    return next(new AppError('API Key necessária.', 401, 'API_KEY_REQUIRED'));
  }

  const key = header.slice(7);
  const isTest = key.startsWith('sk_test_');
  const isLive = key.startsWith('sk_live_');

  if (!isTest && !isLive) {
    return next(new AppError('Formato de API Key inválido.', 401, 'INVALID_API_KEY'));
  }

  req.apiKey = {
    raw: key,
    rawPrefix: key.slice(0, 16),
    environment: isTest ? 'sandbox' : 'production',
  };

  return next();
}
