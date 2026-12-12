/**
 * Exemplo Node — criar pagamento sandbox com fetch.
 *
 * Uso:
 *   set KP_SECRET=sk_test_…
 *   node docs/examples/create-payment.mjs
 */

const API = process.env.KP_API || 'http://localhost:4000/api/v1';
const SECRET = process.env.KP_SECRET;

if (!SECRET) {
  console.error('Defina KP_SECRET=sk_test_…');
  process.exit(1);
}

const response = await fetch(`${API}/payments`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${SECRET}`,
    'Content-Type': 'application/json',
    'Idempotency-Key': `demo-${Date.now()}`,
  },
  body: JSON.stringify({
    amount: 1500,
    currency: 'AOA',
    description: 'Exemplo Node fetch',
    reference: `NODE-${Date.now().toString().slice(-6)}`,
  }),
});

const payload = await response.json();

if (!response.ok) {
  console.error('Erro:', payload);
  process.exit(1);
}

console.log('Pagamento criado:', payload.data.id);
console.log('Estado:', payload.data.status);
console.log('Checkout:', payload.data.checkout_url);
