/**
 * Exemplo com @kwanzapay/sdk
 *
 *   set KP_SECRET=sk_test_…
 *   node docs/examples/sdk-create-payment.mjs
 */

import { KwanzaPay } from '../../sdk/src/index.js';

const secretKey = process.env.KP_SECRET;
if (!secretKey) {
  console.error('Defina KP_SECRET=sk_test_…');
  process.exit(1);
}

const kp = new KwanzaPay({
  secretKey,
  baseUrl: process.env.KP_API || 'http://localhost:4000/api/v1',
});

const payment = await kp.createPayment({
  amount: 3200,
  currency: 'AOA',
  description: 'Exemplo SDK',
  reference: `SDK-${Date.now().toString().slice(-6)}`,
  idempotencyKey: `sdk-${Date.now()}`,
});

console.log('id:', payment.id);
console.log('status:', payment.status);
console.log('checkout:', payment.checkout_url);

const methods = await kp.listPaymentMethods();
console.log('methods:', methods);
