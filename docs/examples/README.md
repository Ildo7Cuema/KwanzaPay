# Exemplos de integração KwanzaPay

Pré-requisitos:

1. Criar uma aplicação em **Desenvolvedores**
2. Guardar a `sk_test_…` mostrada uma vez
3. API local em `http://localhost:4000`

## cURL — criar e consultar

```bash
export KP_SECRET=sk_test_SUBSTITUA
export KP_API=http://localhost:4000/api/v1

curl -sS -X POST "$KP_API/payments" \
  -H "Authorization: Bearer $KP_SECRET" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: demo-$(date +%s)" \
  -d '{
    "amount": 1500,
    "currency": "AOA",
    "description": "Exemplo curl",
    "reference": "CURL-001"
  }'
```

Abrir o `checkout_url` devolvido no browser e confirmar com **Simular aprovação**.

```bash
curl -sS "$KP_API/payments/PAYMENT_ID"
```

## Node.js (fetch nativo)

Ver [`create-payment.mjs`](./create-payment.mjs).

```bash
node docs/examples/create-payment.mjs
```

## SDK JavaScript

```bash
cd sdk && npm install
node ../docs/examples/sdk-create-payment.mjs
```

## Fluxo recomendado

1. Backend do comerciante cria o pagamento com `sk_test_`
2. Redirecciona o cliente para `checkout_url`
3. Escuta webhooks `payment.succeeded` / `payment.failed`
4. Confirma o estado com `GET /payments/{id}`
