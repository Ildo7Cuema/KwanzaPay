# KwanzaPay — API REST v1

Base URL: `/api/v1`  
OpenAPI: [`openapi.yaml`](./openapi.yaml) · `GET /api/v1/openapi.json`

## Autenticação

| Contexto | Método |
|----------|--------|
| Portal (Admin/Dev/Comerciante) | Bearer JWT (sessão Supabase) |
| Integração de pagamentos | `Authorization: Bearer sk_test_…` (sandbox) |
| Checkout público | Sem autenticação (campos limitados) |

> Produção (`sk_live_`) ainda está bloqueada no motor de pagamentos.

## Payments

### Criar pagamento

```http
POST /payments
Authorization: Bearer sk_test_…
Idempotency-Key: opc-unique-key
Content-Type: application/json

{
  "amount": 2500,
  "currency": "AOA",
  "description": "Encomenda #1042",
  "reference": "ORD-1042"
}
```

Resposta `201` inclui `checkout_url` (`/pay/{id}`).

### Obter pagamento

```http
GET /payments/{id}
```

- Público: campos limitados (valor, estado, checkout)
- Com `sk_test_…` ou JWT: detalhe completo no âmbito da aplicação/comerciante

### Listar (portal)

```http
GET /payments?status=succeeded&limit=20
Authorization: Bearer <jwt>
```

### Confirmar no sandbox (checkout)

```http
POST /payments/{id}/confirm
Content-Type: application/json

{ "simulate": "succeeded" }
```

`simulate`: `succeeded` | `failed` | `pending`

### Cancelar

```http
POST /payments/{id}/cancel
Authorization: Bearer sk_test_…
```

### Criar a partir do portal

```http
POST /payments/sandbox
Authorization: Bearer <jwt>

{
  "application_id": "…",
  "amount": 1500,
  "currency": "AOA",
  "description": "Teste no painel"
}
```

### Métodos

```http
GET /payments/methods
```

## Applications (portal JWT)

- `GET /applications`
- `POST /applications`
- `GET /applications/:id`
- `PATCH /applications/:id`
- `DELETE /applications/:id`

Ao criar uma aplicação são geradas chaves sandbox (`pk_test_` / `sk_test_`). A secret é mostrada **uma única vez**.

## Webhooks

Eventos emitidos (quando existem endpoints activos):

`payment.created` · `payment.pending` · `payment.succeeded` · `payment.failed` · `payment.cancelled`

Headers de entrega:

- `X-KwanzaPay-Event`
- `X-KwanzaPay-Timestamp`
- `X-KwanzaPay-Signature` — HMAC-SHA256 de `{timestamp}.{body}`

## Estados do pagamento

```
created → processing → succeeded | failed | pending
created | pending → cancelled | expired
succeeded → refunded | partially_refunded
```

## Convenções

- Mensagens de erro ao utilizador em português; `error.code` em inglês
- Idempotência: header `Idempotency-Key` em `POST /payments`
- Moeda por omissão: `AOA`
- Rate limiting por IP no gateway

## Exemplos e SDK

- [Exemplos curl / Node](./examples/README.md)
- [SDK JavaScript](../sdk/README.md)
