# Assinaturas KwanzaPay (Freemium)

## Regra

A plataforma usa **freemium**, alinhada a AppyPay / Paystack:

- **Starter grátis** — entrada sem mensalidade; só comissão por pagamento.
- **Planos pagos** — mensalidade a partir de 15 000 AOA/mês × período, com **comissão mais baixa**.
- Comerciantes e developers **não são bloqueados** à entrada; o upgrade é opcional para reduzir custos em volume.

## Planos

| Plano | Período | Preço | Comissão por pagamento |
|-------|---------|-------|------------------------|
| **Starter** | — | **0 AOA** | **2,5% + 50 AOA** |
| **Profissional** | 1 mês | 15 000 AOA | **1,5% + 35 AOA** |
| **Business** | 3 meses | 45 000 AOA | **1,0% + 25 AOA** |
| **Business Semestral** | 6 meses | 90 000 AOA | **0,9% + 25 AOA** |
| **Enterprise** | 12 meses | 180 000 AOA | **0,7% + 20 AOA** |

Preço dos planos pagos = **15 000 × número de meses** do período.

## Comissões por pagamento

Mantidas em paralelo (políticas do banco/adquirente + margem KwanzaPay):

- Valor efectivo vem do **plano activo** (`subscription_plans.percent_fee` / `fixed_fee_aoa`).
- Fallback: `fee_configs.platform_default` (2,5% + 50 AOA = Starter).
- Guardado em `payments.metadata.platform_fee` na criação do pagamento.

## Fluxo

1. Registo → comerciante **activo** + **Starter** provisionado automaticamente
2. Página `/assinatura` — planos pagos abrem **modal de pagamento** na plataforma
3. Pagamento confirmado → plano activo + **fatura** em `/perfil` (imprimível)
4. Só é permitido **upgrade** para plano superior (nunca downgrade / mesmo plano)

## Migrations

1. `database/migrations/004_subscriptions.sql` (instalação nova)
2. `database/migrations/005_freemium_pricing.sql` (quem já tinha o 004 antigo)
3. `database/migrations/006_subscription_invoices.sql` (faturas)

## API

- `GET /api/v1/subscriptions/plans`
- `GET /api/v1/subscriptions/me` (inclui `upgradeable_plan_codes`)
- `POST /api/v1/subscriptions/checkout` `{ planCode }` — cria pendência de pagamento (upgrade only)
- `POST /api/v1/subscriptions/:id/confirm-sandbox` `{ paymentMethod }` — activa + emite fatura
- `GET /api/v1/subscriptions/invoices`
- `GET /api/v1/subscriptions/invoices/:id`

Códigos / tiers: `starter` (0) → `profissional` (1) → `business` (2) → `business_semestral` (3) → `enterprise` (4).

Em produção, o pagamento da assinatura paga passará pelo GPO BAI/EMIS (Modelo C).

Ver também: [comparacao-pricing-gpo.md](./comparacao-pricing-gpo.md).
