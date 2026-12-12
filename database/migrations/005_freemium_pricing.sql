-- KwanzaPay — Actualizar catálogo para freemium (quem já correu 004 antigo).
-- Seguro reexecutar: upsert + desactiva planos legacy.

INSERT INTO public.subscription_plans (
  code, name, billing_period, interval_months, price_aoa,
  percent_fee, fixed_fee_aoa, description, sort_order, is_active
) VALUES
  (
    'starter',
    'Starter',
    'monthly',
    120,
    0.00,
    2.5000,
    50.00,
    'Grátis para começar. API, checkout e painéis. Comissão: 2,5% + 50 AOA por pagamento.',
    1,
    TRUE
  ),
  (
    'profissional',
    'Profissional',
    'monthly',
    1,
    15000.00,
    1.5000,
    35.00,
    '15 000 AOA / mês. Comissão reduzida: 1,5% + 35 AOA. Ideal para PME em crescimento.',
    2,
    TRUE
  ),
  (
    'business',
    'Business',
    'quarterly',
    3,
    45000.00,
    1.0000,
    25.00,
    '45 000 AOA / trimestre (15 000 × 3). Comissão: 1,0% + 25 AOA.',
    3,
    TRUE
  ),
  (
    'business_semestral',
    'Business Semestral',
    'semiannual',
    6,
    90000.00,
    0.9000,
    25.00,
    '90 000 AOA / semestre. Comissão: 0,9% + 25 AOA (faixa FaciConnect).',
    4,
    TRUE
  ),
  (
    'enterprise',
    'Enterprise',
    'annual',
    12,
    180000.00,
    0.7000,
    20.00,
    '180 000 AOA / ano. Comissão: 0,7% + 20 AOA. Volume e suporte prioritário.',
    5,
    TRUE
  )
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  billing_period = EXCLUDED.billing_period,
  interval_months = EXCLUDED.interval_months,
  price_aoa = EXCLUDED.price_aoa,
  percent_fee = EXCLUDED.percent_fee,
  fixed_fee_aoa = EXCLUDED.fixed_fee_aoa,
  description = EXCLUDED.description,
  sort_order = EXCLUDED.sort_order,
  is_active = TRUE;

UPDATE public.subscription_plans
SET is_active = FALSE
WHERE code IN ('mensal', 'trimestral', 'semestral', 'anual');
