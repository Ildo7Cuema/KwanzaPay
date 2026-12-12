# @kwanzapay/sdk

SDK JavaScript inicial para a API KwanzaPay (Node 18+ / browsers com `fetch`).

## Instalação (local)

```bash
cd sdk
npm install
```

No seu projecto:

```js
import { KwanzaPay } from '../sdk/src/index.js';
```

## Uso rápido

```js
import { KwanzaPay } from '@kwanzapay/sdk';

const kp = new KwanzaPay({
  secretKey: process.env.KP_SECRET,
  baseUrl: 'http://localhost:4000/api/v1',
});

const payment = await kp.createPayment({
  amount: 2500,
  currency: 'AOA',
  description: 'Encomenda #42',
  reference: 'ORD-42',
  idempotencyKey: 'ord-42-v1',
});

console.log(payment.checkout_url);
// Redireccionar o cliente para payment.checkout_url
```

## Métodos

| Método | Descrição |
|--------|-----------|
| `createPayment(input)` | Cria pagamento sandbox |
| `getPayment(id)` | Consulta estado |
| `cancelPayment(id)` | Cancela se permitido |
| `listPaymentMethods()` | Métodos disponíveis |

Erros tipados: `KwanzaPayError` com `status` e `code`.
