-- KwanzaPay — Faturas de assinatura (planos pagos)
-- Executar após 004 / 005.

CREATE TABLE IF NOT EXISTS public.subscription_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id UUID NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  subscription_id UUID REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  subscription_payment_id UUID REFERENCES public.subscription_payments(id) ON DELETE SET NULL,
  invoice_number TEXT NOT NULL UNIQUE,
  plan_code TEXT NOT NULL,
  plan_name TEXT NOT NULL,
  amount_aoa NUMERIC(18, 2) NOT NULL CHECK (amount_aoa >= 0),
  currency TEXT NOT NULL DEFAULT 'AOA',
  status TEXT NOT NULL DEFAULT 'paid'
    CHECK (status IN ('draft', 'issued', 'paid', 'cancelled', 'refunded')),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  paid_at TIMESTAMPTZ,
  period_start TIMESTAMPTZ,
  period_end TIMESTAMPTZ,
  customer_name TEXT,
  customer_email TEXT,
  payment_method TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS subscription_invoices_merchant_idx
  ON public.subscription_invoices (merchant_id, issued_at DESC);

CREATE INDEX IF NOT EXISTS subscription_invoices_number_idx
  ON public.subscription_invoices (invoice_number);

GRANT ALL ON TABLE public.subscription_invoices TO anon, authenticated, service_role;

ALTER TABLE public.subscription_invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS subscription_invoices_select_member ON public.subscription_invoices;
CREATE POLICY subscription_invoices_select_member ON public.subscription_invoices
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.merchant_members mm
      WHERE mm.merchant_id = subscription_invoices.merchant_id
        AND mm.user_id = auth.uid()
    )
  );
