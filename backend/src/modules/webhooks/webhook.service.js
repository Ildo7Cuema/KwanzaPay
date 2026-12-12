import { createHmac, randomUUID } from 'node:crypto';
import { getSupabaseAdmin } from '../../config/supabase.js';
import { logger } from '../../config/logger.js';

export function signPayload(secret, timestamp, body) {
  return createHmac('sha256', secret)
    .update(`${timestamp}.${body}`)
    .digest('hex');
}

export function verifyWebhookSignature(secret, timestamp, body, signature) {
  const expected = signPayload(secret, timestamp, body);
  return expected === signature;
}

/**
 * Entrega best-effort de webhooks.
 * Nota: secret_hash na BD é hash; para sandbox usamos um segredo derivado estável por endpoint.
 */
export async function dispatchPaymentWebhook(applicationId, eventType, payment) {
  const admin = getSupabaseAdmin();
  if (!admin) return;

  const { data: endpoints } = await admin
    .from('webhook_endpoints')
    .select('*')
    .eq('application_id', applicationId)
    .eq('is_active', true);

  if (!endpoints?.length) {
    logger.info({ applicationId, eventType }, 'Sem endpoints de webhook activos');
    return;
  }

  const payload = {
    id: `evt_${randomUUID().replaceAll('-', '').slice(0, 20)}`,
    type: eventType,
    created_at: new Date().toISOString(),
    data: {
      payment: {
        id: payment.id,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        reference: payment.reference,
        environment: payment.environment,
        checkout_url: payment.checkout_url,
      },
    },
  };

  const body = JSON.stringify(payload);
  const timestamp = Math.floor(Date.now() / 1000).toString();

  for (const endpoint of endpoints) {
    if (Array.isArray(endpoint.events) && endpoint.events.length > 0) {
      if (!endpoint.events.includes(eventType)) continue;
    }

    // Segredo operacional derivado (endpoints criados na UI futura guardarão secret em claro uma vez).
    const deliverySecret = endpoint.secret_hash?.slice(0, 32) || 'kwanzapay_sandbox_secret';
    const signature = signPayload(deliverySecret, timestamp, body);

    try {
      const response = await fetch(endpoint.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-KwanzaPay-Event': eventType,
          'X-KwanzaPay-Timestamp': timestamp,
          'X-KwanzaPay-Signature': signature,
        },
        body,
      });

      logger.info(
        {
          endpointId: endpoint.id,
          status: response.status,
          eventType,
          paymentId: payment.id,
        },
        'Webhook entregue',
      );
    } catch (error) {
      logger.warn(
        {
          endpointId: endpoint.id,
          eventType,
          err: error.message,
        },
        'Falha na entrega de webhook',
      );
    }
  }
}

export function mapStatusToWebhookEvent(status) {
  const map = {
    created: 'payment.created',
    pending: 'payment.pending',
    succeeded: 'payment.succeeded',
    failed: 'payment.failed',
    cancelled: 'payment.cancelled',
  };
  return map[status] || null;
}
