import { assertActiveSubscription } from '../modules/subscriptions/subscriptions.service.js';

/**
 * Bloqueia operações de produto sem assinatura activa.
 * Admin / superadmin passam. Erro 402 SUBSCRIPTION_REQUIRED.
 */
export async function requireActiveSubscription(req, _res, next) {
  try {
    await assertActiveSubscription(req.user);
    next();
  } catch (error) {
    next(error);
  }
}
