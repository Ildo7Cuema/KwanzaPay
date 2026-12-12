# Revisão de segurança — ETAPA 6 (sandbox)

Data: 2026-12-02 · Âmbito: motor de pagamentos + API keys + webhooks

## Controlos presentes

| Área | Estado | Notas |
|------|--------|-------|
| API Key secret hashed (SHA-256) | OK | Nunca guardada em claro após criação |
| Secret mostrada uma vez | OK | UI + rotate |
| Produção `sk_live_` bloqueada no motor | OK | `PRODUCTION_DISABLED` |
| Isolamento comerciante em list/get | OK | filtro por `merchant_id` / `application_id` |
| Checkout público limitado | OK | `publicPaymentView` sem metadata sensível |
| Confirmação directa só sandbox | OK | `SANDBOX_ONLY` |
| Webhook HMAC | OK | `timestamp.body` |
| Helmet + rate limit | OK | gateway Express |
| JWT portal via JWKS Supabase | OK | com fallback local em dev |

## Riscos / follow-ups

1. **Webhook secret**: `secret_hash` ainda não tem secret em claro recuperável para o comerciante — documentar UX de rotação.
2. **GET /payments/:id público**: qualquer UUID conhecido é consultável (campos limitados) — aceitável no sandbox; em produção considerar token de checkout de curta duração.
3. **Confirm sandbox sem auth**: intencional para checkout hospedado; garantir que produção nunca usa este endpoint.
4. **Superadmin sem comerciante**: `/applications` devolve `MERCHANT_REQUIRED` — UX, não falha de segurança.
5. **Idempotência**: unique `(application_id, environment, idempotency_key)` — validado pelo schema; testes de regressão recomendados com chave real.

## Testes automatizados

```bash
cd backend && npm test
```

Cobertura desta etapa: state machine, SandboxAdapter, api keys, webhooks HMAC, auth negativa em `/payments`.
