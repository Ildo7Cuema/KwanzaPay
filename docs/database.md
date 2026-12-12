# KwanzaPay — Modelo de Base de Dados

## Motor

PostgreSQL via Supabase. Migrations em `database/migrations/`, seeds em `database/seeds/`, RLS em `database/policies/`.

## Diagrama lógico (MVP)

```text
profiles ──┬── user_roles ── roles ── role_permissions ── permissions
           │
           └── merchant_members ── merchants ──┬── applications ── api_keys
                                               │                 └── webhook_endpoints
                                               ├── payments ── payment_events
                                               │            └── refunds
                                               └── transaction_fees ── fee_configs

providers ── provider_methods
          └── provider_credentials (encriptadas)
```

## Tabelas principais

### Autenticação e acesso
- `profiles` — extensão de `auth.users`
- `roles`, `permissions`, `user_roles`, `role_permissions`
- `audit_logs`

### Comerciantes
- `merchants` — empresa, estado (`pending`, `active`, `suspended`, `rejected`)
- `merchant_members` — utilizadores da empresa + papel
- `merchant_documents` — documentos de onboarding

### Aplicações e credenciais
- `applications` — app do comerciante (sandbox/live configs)
- `api_keys` — hash da secret; public key em claro; ambiente; revogação
- `application_domains` — domínios autorizados

### Provedores
- `providers`, `provider_credentials`, `provider_methods`, `provider_configs`

### Pagamentos
- `payments` — valor, moeda AOA, estado, idempotency_key, environment
- `payment_attempts`, `payment_events`, `payment_methods`, `refunds`

### Webhooks
- `webhook_endpoints`, `webhook_events`, `webhook_deliveries`

### Financeiro
- `fee_configs`, `transaction_fees`, `settlements`, `reconciliation_records`
- `plans` — Starter, Professional, Business, Enterprise

## Estados de pagamento

`created` → `pending` → `processing` → `succeeded` | `failed` | `cancelled` | `expired`  
`succeeded` → `refunded` | `partially_refunded`

Transições inválidas são rejeitadas pela máquina de estados no backend.

## Isolamento multi-tenant

- Toda a linha de negócio tem `merchant_id`
- RLS: utilizador autenticado só vê comerciantes (`merchants`) onde é membro
- Operações privilegiadas (admin, service role) só no backend
- Service Role Key **nunca** no frontend

## Índices críticos

- `payments(merchant_id, created_at)`
- `payments(idempotency_key)` UNIQUE por aplicação/ambiente
- `api_keys(key_prefix, environment)`
- `webhook_deliveries(endpoint_id, status, created_at)`
