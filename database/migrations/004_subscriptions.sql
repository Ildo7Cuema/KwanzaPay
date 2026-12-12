-- KwanzaPay — Assinaturas freemium + comissões por pagamento
-- Executar no SQL Editor do Supabase após 000, 002 e 003.
-- Modelo: Starter grátis (entrada) + planos pagos com % mais baixa
-- (competir com AppyPay / FaciConnect / Paystack).

CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  billing_period TEXT NOT NULL
    CHECK (billing_period IN ('monthly', 'quarterly', 'semiannual', 'annual')),
  interval_months INTEGER NOT NULL CHECK (interval_months > 0),
  price_aoa NUMERIC(18, 2) NOT NULL CHECK (price_aoa >= 0),
  percent_fee NUMERIC(8, 4) NOT NULL DEFAULT 2.5000
    CHECK (percent_fee >= 0 AND percent_fee <= 100),
  fixed_fee_aoa NUMERIC(18, 2) NOT NULL DEFAULT 50.00
    CHECK (fixed_fee_aoa >= 0),
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id UUID NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES public.subscription_plans(id),
  status TEXT NOT NULL DEFAULT 'pending_payment'
    CHECK (status IN ('pending_payment', 'active', 'past_due', 'cancelled', 'expired')),
  amount_aoa NUMERIC(18, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'AOA',
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS subscriptions_merchant_status_idx
  ON public.subscriptions (merchant_id, status);

CREATE INDEX IF NOT EXISTS subscriptions_period_end_idx
  ON public.subscriptions (current_period_end);

CREATE TABLE IF NOT EXISTS public.subscription_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES public.subscriptions(id) ON DELETE CASCADE,
  amount_aoa NUMERIC(18, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'AOA',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'succeeded', 'failed', 'cancelled')),
  provider TEXT NOT NULL DEFAULT 'sandbox',
  provider_ref TEXT,
  paid_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Freemium: Starter grátis + planos pagos com comissão progressivamente mais baixa.
INSERT INTO public.subscription_plans (
  code, name, billing_period, interval_months, price_aoa,
  percent_fee, fixed_fee_aoa, description, sort_order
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
    1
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
    2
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
    3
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
    4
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
    5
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

-- Desactiva planos antigos (assinatura obrigatória a 2,5%).
UPDATE public.subscription_plans
SET is_active = FALSE
WHERE code IN ('mensal', 'trimestral', 'semestral', 'anual');

GRANT ALL ON TABLE public.subscription_plans TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.subscriptions TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.subscription_payments TO anon, authenticated, service_role;

ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS subscription_plans_select_authenticated ON public.subscription_plans;
CREATE POLICY subscription_plans_select_authenticated ON public.subscription_plans
  FOR SELECT TO authenticated
  USING (is_active = TRUE);

DROP POLICY IF EXISTS subscriptions_select_member ON public.subscriptions;
CREATE POLICY subscriptions_select_member ON public.subscriptions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.merchant_members mm
      WHERE mm.merchant_id = subscriptions.merchant_id
        AND mm.user_id = auth.uid()
    )
  );
