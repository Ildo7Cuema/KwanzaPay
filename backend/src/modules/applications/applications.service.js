import { getSupabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { generateApiKeyPair } from './apiKeys.js';

function getAdminOrThrow() {
  const admin = getSupabaseAdmin();
  if (!admin) {
    throw new AppError('Supabase não configurado.', 503, 'SUPABASE_UNAVAILABLE');
  }
  return admin;
}

async function resolveMerchantId(user) {
  if (user.merchantId) {
    return user.merchantId;
  }

  const admin = getAdminOrThrow();
  const { data, error } = await admin
    .from('merchant_members')
    .select('merchant_id')
    .eq('user_id', user.id)
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new AppError(error.message, 500, 'MERCHANT_LOOKUP_FAILED');
  }

  if (!data?.merchant_id) {
    throw new AppError(
      'Nenhum comerciante associado a esta conta. Complete o registo primeiro.',
      400,
      'MERCHANT_REQUIRED',
    );
  }

  return data.merchant_id;
}

async function assertApplicationAccess(applicationId, merchantId) {
  const admin = getAdminOrThrow();
  const { data, error } = await admin
    .from('applications')
    .select('*')
    .eq('id', applicationId)
    .eq('merchant_id', merchantId)
    .neq('status', 'deleted')
    .maybeSingle();

  if (error) {
    throw new AppError(error.message, 500, 'APPLICATION_LOOKUP_FAILED');
  }

  if (!data) {
    throw new AppError('Aplicação não encontrada.', 404, 'APPLICATION_NOT_FOUND');
  }

  return data;
}

async function insertKeyPair(applicationId, environment) {
  const admin = getAdminOrThrow();
  const pair = generateApiKeyPair(environment);

  const rows = [
    {
      application_id: applicationId,
      environment,
      key_type: 'public',
      key_prefix: pair.publicKey,
      key_hash: null,
    },
    {
      application_id: applicationId,
      environment,
      key_type: 'secret',
      key_prefix: pair.secretPrefix,
      key_hash: pair.secretHash,
    },
  ];

  const { error } = await admin.from('api_keys').insert(rows);
  if (error) {
    throw new AppError(error.message, 500, 'API_KEY_CREATE_FAILED');
  }

  return {
    environment,
    public_key: pair.publicKey,
    secret_key: pair.secretKey,
  };
}

function sanitizeApplication(app, keys = []) {
  return {
    id: app.id,
    merchant_id: app.merchant_id,
    name: app.name,
    description: app.description,
    website_url: app.website_url,
    return_url: app.return_url,
    status: app.status,
    created_at: app.created_at,
    updated_at: app.updated_at,
    api_keys: keys.map((key) => ({
      id: key.id,
      environment: key.environment,
      key_type: key.key_type,
      key_prefix: key.key_type === 'public' ? key.key_prefix : `${key.key_prefix}…`,
      revoked_at: key.revoked_at,
      last_used_at: key.last_used_at,
      created_at: key.created_at,
    })),
  };
}

export async function listApplications(user) {
  const admin = getAdminOrThrow();
  const merchantId = await resolveMerchantId(user);

  const { data, error } = await admin
    .from('applications')
    .select('*')
    .eq('merchant_id', merchantId)
    .neq('status', 'deleted')
    .order('created_at', { ascending: false });

  if (error) {
    throw new AppError(error.message, 500, 'APPLICATION_LIST_FAILED');
  }

  return data || [];
}

export async function getApplication(user, applicationId) {
  const merchantId = await resolveMerchantId(user);
  const app = await assertApplicationAccess(applicationId, merchantId);
  const admin = getAdminOrThrow();

  const { data: keys, error } = await admin
    .from('api_keys')
    .select('id, environment, key_type, key_prefix, revoked_at, last_used_at, created_at')
    .eq('application_id', applicationId)
    .is('revoked_at', null)
    .order('created_at', { ascending: false });

  if (error) {
    throw new AppError(error.message, 500, 'API_KEY_LIST_FAILED');
  }

  return sanitizeApplication(app, keys || []);
}

export async function createApplication(user, payload) {
  const admin = getAdminOrThrow();
  const merchantId = await resolveMerchantId(user);

  const { data: app, error } = await admin
    .from('applications')
    .insert({
      merchant_id: merchantId,
      name: payload.name,
      description: payload.description || null,
      website_url: payload.websiteUrl || null,
      return_url: payload.returnUrl || null,
      status: 'active',
    })
    .select('*')
    .single();

  if (error) {
    throw new AppError(error.message, 500, 'APPLICATION_CREATE_FAILED');
  }

  const sandboxKeys = await insertKeyPair(app.id, 'sandbox');

  return {
    application: sanitizeApplication(app),
    credentials: {
      sandbox: sandboxKeys,
      note: 'A secret key é mostrada apenas uma vez. Guarde-a em local seguro.',
    },
  };
}

export async function updateApplication(user, applicationId, payload) {
  const merchantId = await resolveMerchantId(user);
  await assertApplicationAccess(applicationId, merchantId);
  const admin = getAdminOrThrow();

  const updates = {
    updated_at: new Date().toISOString(),
  };

  if (payload.name !== undefined) updates.name = payload.name;
  if (payload.description !== undefined) updates.description = payload.description;
  if (payload.websiteUrl !== undefined) updates.website_url = payload.websiteUrl;
  if (payload.returnUrl !== undefined) updates.return_url = payload.returnUrl;
  if (payload.status !== undefined) updates.status = payload.status;

  const { data, error } = await admin
    .from('applications')
    .update(updates)
    .eq('id', applicationId)
    .select('*')
    .single();

  if (error) {
    throw new AppError(error.message, 500, 'APPLICATION_UPDATE_FAILED');
  }

  return sanitizeApplication(data);
}

export async function deleteApplication(user, applicationId) {
  const merchantId = await resolveMerchantId(user);
  await assertApplicationAccess(applicationId, merchantId);
  const admin = getAdminOrThrow();

  const { error } = await admin
    .from('applications')
    .update({ status: 'deleted', updated_at: new Date().toISOString() })
    .eq('id', applicationId);

  if (error) {
    throw new AppError(error.message, 500, 'APPLICATION_DELETE_FAILED');
  }

  await admin
    .from('api_keys')
    .update({ revoked_at: new Date().toISOString() })
    .eq('application_id', applicationId)
    .is('revoked_at', null);

  return { id: applicationId, status: 'deleted' };
}

export async function rotateApiKeys(user, applicationId, environment = 'sandbox') {
  const merchantId = await resolveMerchantId(user);
  await assertApplicationAccess(applicationId, merchantId);
  const admin = getAdminOrThrow();

  await admin
    .from('api_keys')
    .update({ revoked_at: new Date().toISOString() })
    .eq('application_id', applicationId)
    .eq('environment', environment)
    .is('revoked_at', null);

  const credentials = await insertKeyPair(applicationId, environment);

  return {
    credentials,
    note: 'Chaves anteriores revogadas. A nova secret key é mostrada apenas uma vez.',
  };
}
