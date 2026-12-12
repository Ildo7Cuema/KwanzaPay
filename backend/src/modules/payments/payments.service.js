import { getSupabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { env } from '../../config/env.js';
import { assertTransition } from './stateMachine.js';
import { getProviderAdapter } from '../providers/index.js';
import { dispatchPaymentWebhook, mapStatusToWebhookEvent } from '../webhooks/webhook.service.js';
import {
  calculatePlatformFee,
  getActiveSubscription,
  getPlatformFeeForMerchant,
} from '../subscriptions/subscriptions.service.js';

function getAdminOrThrow() {
  const admin = getSupabaseAdmin();
  if (!admin) {
    throw new AppError('Supabase não configurado.', 503, 'SUPABASE_UNAVAILABLE');
  }
  return admin;
}

function checkoutBaseUrl() {
  const frontend = env.CORS_ORIGIN?.split(',')[0]?.trim() || 'http://localhost:5173';
  return frontend.replace(/\/$/, '');
}

async function recordEvent(admin, paymentId, fromStatus, toStatus, source, payload = {}) {
  await admin.from('payment_events').insert({
    payment_id: paymentId,
    from_status: fromStatus,
    to_status: toStatus,
    source,
    payload,
  });
}

async function transitionPayment(admin, payment, toStatus, source, payload = {}) {
  assertTransition(payment.status, toStatus);

  const { data, error } = await admin
    .from('payments')
    .update({
      status: toStatus,
      updated_at: new Date().toISOString(),
      ...(payload.external_id ? { external_id: payload.external_id } : {}),
      ...(payload.metadata ? { metadata: payload.metadata } : {}),
    })
    .eq('id', payment.id)
    .select('*')
    .single();

  if (error) {
    throw new AppError(error.message, 500, 'PAYMENT_UPDATE_FAILED');
  }

  await recordEvent(admin, payment.id, payment.status, toStatus, source, payload);

  const eventType = mapStatusToWebhookEvent(toStatus);
  if (eventType) {
    await dispatchPaymentWebhook(payment.application_id, eventType, data);
  }

  return data;
}

async function resolveSandboxProviderId(admin) {
  const { data } = await admin
    .from('providers')
    .select('id')
    .eq('code', 'sandbox')
    .maybeSingle();
  return data?.id || null;
}

export async function createPayment(apiAuth, body, idempotencyKey) {
  const admin = getAdminOrThrow();

  if (apiAuth.environment === 'production') {
    throw new AppError(
      'Ambiente de produção ainda não está activo para o motor de pagamentos. Use sk_test_.',
      403,
      'PRODUCTION_DISABLED',
    );
  }

  let merchantId = apiAuth.merchantId;

  if (apiAuth.allowMerchantScope || apiAuth.isAdmin) {
    const { data: application, error: appError } = await admin
      .from('applications')
      .select('id, merchant_id, status')
      .eq('id', apiAuth.applicationId)
      .maybeSingle();

    if (appError || !application || application.status !== 'active') {
      throw new AppError('Aplicação inválida ou suspensa.', 403, 'APPLICATION_INACTIVE');
    }

    if (!apiAuth.isAdmin && application.merchant_id !== apiAuth.merchantId) {
      throw new AppError('Aplicação não pertence a este comerciante.', 403, 'APPLICATION_FORBIDDEN');
    }

    merchantId = application.merchant_id;
  }

  if (!merchantId) {
    throw new AppError('Comerciante em falta para o pagamento.', 400, 'MERCHANT_REQUIRED');
  }

  const activeSub = await getActiveSubscription(merchantId);
  if (!activeSub && !apiAuth.isAdmin) {
    throw new AppError(
      'Comerciante sem assinatura activa. Active um plano em /assinatura.',
      402,
      'SUBSCRIPTION_REQUIRED',
    );
  }

  const feeConfig = await getPlatformFeeForMerchant(merchantId);
  const feeBreakdown = calculatePlatformFee(body.amount, feeConfig);

  if (idempotencyKey) {
    const { data: existing } = await admin
      .from('payments')
      .select('*')
      .eq('application_id', apiAuth.applicationId)
      .eq('environment', apiAuth.environment)
      .eq('idempotency_key', idempotencyKey)
      .maybeSingle();

    if (existing) {
      return existing;
    }
  }

  const providerId = await resolveSandboxProviderId(admin);
  const amount = Number(body.amount);

  const { data: created, error } = await admin
    .from('payments')
    .insert({
      merchant_id: merchantId,
      application_id: apiAuth.applicationId,
      provider_id: providerId,
      environment: apiAuth.environment,
      amount,
      currency: body.currency || 'AOA',
      description: body.description || null,
      reference: body.reference || null,
      status: 'created',
      idempotency_key: idempotencyKey || null,
      metadata: {
        ...(body.metadata || {}),
        platform_fee: feeBreakdown,
      },
    })
    .select('*')
    .single();

  if (error) {
    throw new AppError(error.message, 500, 'PAYMENT_CREATE_FAILED');
  }

  const checkoutUrl = `${checkoutBaseUrl()}/pay/${created.id}`;

  const { data: withCheckout, error: checkoutError } = await admin
    .from('payments')
    .update({
      checkout_url: checkoutUrl,
      updated_at: new Date().toISOString(),
    })
    .eq('id', created.id)
    .select('*')
    .single();

  if (checkoutError) {
    throw new AppError(checkoutError.message, 500, 'PAYMENT_CHECKOUT_FAILED');
  }

  await recordEvent(admin, created.id, null, 'created', 'api', { checkout_url: checkoutUrl });
  await dispatchPaymentWebhook(apiAuth.applicationId, 'payment.created', withCheckout);

  return withCheckout;
}

export async function getPaymentById(paymentId, access) {
  const admin = getAdminOrThrow();
  let query = admin.from('payments').select('*').eq('id', paymentId);

  if (access?.applicationId) {
    query = query.eq('application_id', access.applicationId);
  }
  if (access?.merchantId) {
    query = query.eq('merchant_id', access.merchantId);
  }

  const { data, error } = await query.maybeSingle();
  if (error) {
    throw new AppError(error.message, 500, 'PAYMENT_LOOKUP_FAILED');
  }
  if (!data) {
    throw new AppError('Pagamento não encontrado.', 404, 'PAYMENT_NOT_FOUND');
  }
  return data;
}

export async function listPayments(access, { status, limit = 50 } = {}) {
  const admin = getAdminOrThrow();
  let query = admin
    .from('payments')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(Math.min(Number(limit) || 50, 100));

  if (access?.merchantId) {
    query = query.eq('merchant_id', access.merchantId);
  }
  if (access?.applicationId) {
    query = query.eq('application_id', access.applicationId);
  }
  if (status) {
    query = query.eq('status', status);
  }

  const { data, error } = await query;
  if (error) {
    throw new AppError(error.message, 500, 'PAYMENT_LIST_FAILED');
  }
  return data || [];
}

export async function cancelPayment(paymentId, access) {
  const admin = getAdminOrThrow();
  const payment = await getPaymentById(paymentId, access);

  if (['succeeded', 'refunded', 'partially_refunded'].includes(payment.status)) {
    throw new AppError('Não é possível cancelar um pagamento já concluído.', 409, 'PAYMENT_NOT_CANCELLABLE');
  }

  const adapter = getProviderAdapter('sandbox');
  if (payment.external_id) {
    await adapter.cancelPayment(payment.external_id);
  }

  return transitionPayment(admin, payment, 'cancelled', 'api');
}

/**
 * Confirma pagamento no checkout sandbox.
 * simulate: succeeded | failed | pending
 */
export async function confirmSandboxPayment(paymentId, simulate = 'succeeded') {
  const admin = getAdminOrThrow();
  const payment = await getPaymentById(paymentId);

  if (!['created', 'pending', 'processing'].includes(payment.status)) {
    throw new AppError(
      `Pagamento não pode ser confirmado no estado actual (${payment.status}).`,
      409,
      'PAYMENT_NOT_CONFIRMABLE',
    );
  }

  let current = payment;

  if (current.status === 'created') {
    current = await transitionPayment(admin, current, 'processing', 'checkout');
  } else if (current.status === 'pending') {
    current = await transitionPayment(admin, current, 'processing', 'checkout');
  }

  const adapter = getProviderAdapter('sandbox');
  const providerResult = await adapter.createPayment({
    amount: current.amount,
    currency: current.currency,
    metadata: { ...(current.metadata || {}), simulate },
  });

  const metadata = {
    ...(current.metadata || {}),
    simulate,
    provider: providerResult.raw,
  };

  return transitionPayment(admin, current, providerResult.status, 'sandbox_adapter', {
    external_id: providerResult.externalId,
    metadata,
  });
}

export async function resolveMerchantAccess(user) {
  if (!user?.id) {
    throw new AppError('Autenticação necessária.', 401, 'UNAUTHORIZED');
  }

  if (user.role === 'superadmin' || user.role === 'admin') {
    return { merchantId: null, isAdmin: true };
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
    throw new AppError('Nenhum comerciante associado.', 400, 'MERCHANT_REQUIRED');
  }

  return { merchantId: data.merchant_id, isAdmin: false };
}
