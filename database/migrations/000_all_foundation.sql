-- KwanzaPay — schema completo da fundação
-- Executar no SQL Editor do Supabase (Dashboard → SQL → New query)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  locale TEXT NOT NULL DEFAULT 'pt-AO',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS public.role_permissions (
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  ip_address INET,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  monthly_fee_aoa NUMERIC(18, 2) NOT NULL DEFAULT 0,
  percent_fee NUMERIC(8, 4) NOT NULL DEFAULT 0,
  fixed_fee_aoa NUMERIC(18, 2) NOT NULL DEFAULT 0,
  monthly_volume_limit NUMERIC(18, 2),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.merchants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_name TEXT NOT NULL,
  trade_name TEXT,
  nif TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'active', 'suspended', 'rejected')),
  plan_id UUID REFERENCES public.plans(id),
  country_code TEXT NOT NULL DEFAULT 'AO',
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.merchant_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id UUID NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  member_role TEXT NOT NULL DEFAULT 'member'
    CHECK (member_role IN ('owner', 'admin', 'developer', 'finance', 'member')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (merchant_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id UUID NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  website_url TEXT,
  return_url TEXT,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'suspended', 'deleted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  environment TEXT NOT NULL CHECK (environment IN ('sandbox', 'production')),
  key_type TEXT NOT NULL CHECK (key_type IN ('public', 'secret')),
  key_prefix TEXT NOT NULL,
  key_hash TEXT,
  last_used_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  priority INT NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id UUID NOT NULL REFERENCES public.merchants(id),
  application_id UUID NOT NULL REFERENCES public.applications(id),
  provider_id UUID REFERENCES public.providers(id),
  environment TEXT NOT NULL CHECK (environment IN ('sandbox', 'production')),
  amount NUMERIC(18, 2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'AOA',
  description TEXT,
  reference TEXT,
  status TEXT NOT NULL DEFAULT 'created'
    CHECK (status IN (
      'created', 'pending', 'processing', 'succeeded', 'failed',
      'cancelled', 'expired', 'refunded', 'partially_refunded'
    )),
  idempotency_key TEXT,
  checkout_url TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  external_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (application_id, environment, idempotency_key)
);

CREATE TABLE IF NOT EXISTS public.payment_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'system',
  payload JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.webhook_endpoints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  secret_hash TEXT NOT NULL,
  events TEXT[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_merchant_created
  ON public.payments (merchant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments (status);
CREATE INDEX IF NOT EXISTS idx_api_keys_prefix ON public.api_keys (key_prefix);
CREATE INDEX IF NOT EXISTS idx_merchant_members_user ON public.merchant_members (user_id);

INSERT INTO public.roles (code, name, description) VALUES
  ('admin', 'Administrador', 'Controlo global da plataforma'),
  ('developer', 'Desenvolvedor', 'Gestão de aplicações e integrações'),
  ('merchant', 'Comerciante', 'Gestão financeira e operacional da empresa')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.permissions (code, name) VALUES
  ('admin.dashboard.read', 'Ver dashboard administrativo'),
  ('merchants.manage', 'Gerir comerciantes'),
  ('providers.manage', 'Gerir provedores'),
  ('applications.manage', 'Gerir aplicações'),
  ('payments.read', 'Consultar pagamentos'),
  ('payments.create', 'Criar pagamentos'),
  ('webhooks.manage', 'Gerir webhooks'),
  ('reports.read', 'Consultar relatórios')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.plans (code, name, monthly_fee_aoa, percent_fee, fixed_fee_aoa, monthly_volume_limit) VALUES
  ('starter', 'Starter', 0, 2.5000, 50.00, 5000000),
  ('professional', 'Professional', 25000, 2.0000, 35.00, 50000000),
  ('business', 'Business', 75000, 1.5000, 25.00, 250000000),
  ('enterprise', 'Enterprise', 0, 1.0000, 0.00, NULL)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.providers (code, name, is_active, priority) VALUES
  ('sandbox', 'KwanzaPay Sandbox', TRUE, 1)
ON CONFLICT (code) DO NOTHING;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchant_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_endpoints ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS merchant_members_select_own ON public.merchant_members;
CREATE POLICY merchant_members_select_own ON public.merchant_members
  FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS merchants_select_member ON public.merchants;
CREATE POLICY merchants_select_member ON public.merchants
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.merchant_members mm
      WHERE mm.merchant_id = merchants.id AND mm.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS applications_select_member ON public.applications;
CREATE POLICY applications_select_member ON public.applications
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.merchant_members mm
      WHERE mm.merchant_id = applications.merchant_id AND mm.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS payments_select_member ON public.payments;
CREATE POLICY payments_select_member ON public.payments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.merchant_members mm
      WHERE mm.merchant_id = payments.merchant_id AND mm.user_id = auth.uid()
    )
  );
