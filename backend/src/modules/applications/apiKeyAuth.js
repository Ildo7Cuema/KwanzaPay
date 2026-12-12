import { getSupabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { hashSecret } from './apiKeys.js';

/**
 * Valida Secret API Key e anexa application/merchant/environment ao request.
 */
export async function authenticateApiKey(req, _res, next) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new AppError('API Key necessária.', 401, 'API_KEY_REQUIRED');
    }

    const key = header.slice(7);
    const isTest = key.startsWith('sk_test_');
    const isLive = key.startsWith('sk_live_');

    if (!isTest && !isLive) {
      throw new AppError('Formato de API Key inválido.', 401, 'INVALID_API_KEY');
    }

    const environment = isTest ? 'sandbox' : 'production';
    const prefix = key.slice(0, 12);
    const admin = getSupabaseAdmin();

    if (!admin) {
      throw new AppError('Supabase não configurado.', 503, 'SUPABASE_UNAVAILABLE');
    }

    const { data: keys, error } = await admin
      .from('api_keys')
      .select('id, application_id, environment, key_type, key_prefix, key_hash, revoked_at')
      .eq('key_type', 'secret')
      .eq('environment', environment)
      .eq('key_prefix', prefix)
      .is('revoked_at', null)
      .limit(20);

    if (error) {
      throw new AppError(error.message, 500, 'API_KEY_LOOKUP_FAILED');
    }

    const match = (keys || []).find((row) => row.key_hash === hashSecret(key));
    if (!match) {
      throw new AppError('API Key inválida ou revogada.', 401, 'INVALID_API_KEY');
    }

    const { data: application, error: appError } = await admin
      .from('applications')
      .select('id, merchant_id, name, status, return_url')
      .eq('id', match.application_id)
      .maybeSingle();

    if (appError || !application || application.status !== 'active') {
      throw new AppError('Aplicação inválida ou suspensa.', 403, 'APPLICATION_INACTIVE');
    }

    await admin
      .from('api_keys')
      .update({ last_used_at: new Date().toISOString() })
      .eq('id', match.id);

    req.apiAuth = {
      apiKeyId: match.id,
      applicationId: application.id,
      merchantId: application.merchant_id,
      applicationName: application.name,
      returnUrl: application.return_url,
      environment,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}
