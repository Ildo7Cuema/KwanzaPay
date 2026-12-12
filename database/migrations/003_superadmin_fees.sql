-- KwanzaPay — Superadmin + comissões da plataforma
-- Executar no SQL Editor do Supabase

INSERT INTO public.roles (code, name, description) VALUES
  ('superadmin', 'Super Administrador', 'Acesso total à plataforma KwanzaPay')
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.fee_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE DEFAULT 'platform_default',
  name TEXT NOT NULL DEFAULT 'Comissão padrão da plataforma',
  percent_fee NUMERIC(8, 4) NOT NULL DEFAULT 2.5000
    CHECK (percent_fee >= 0 AND percent_fee <= 100),
  fixed_fee_aoa NUMERIC(18, 2) NOT NULL DEFAULT 50.00
    CHECK (fixed_fee_aoa >= 0),
  min_fee_aoa NUMERIC(18, 2) NOT NULL DEFAULT 0
    CHECK (min_fee_aoa >= 0),
  max_fee_aoa NUMERIC(18, 2),
  currency TEXT NOT NULL DEFAULT 'AOA',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.fee_configs (
  code, name, percent_fee, fixed_fee_aoa, min_fee_aoa, notes
) VALUES (
  'platform_default',
  'Comissão padrão da plataforma',
  2.5000,
  50.00,
  0,
  'Comissão aplicada por pagamento processado via KwanzaPay'
)
ON CONFLICT (code) DO NOTHING;

GRANT ALL ON TABLE public.fee_configs TO anon, authenticated, service_role;

ALTER TABLE public.fee_configs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS fee_configs_select_authenticated ON public.fee_configs;
CREATE POLICY fee_configs_select_authenticated ON public.fee_configs
  FOR SELECT TO authenticated
  USING (true);

-- Promover um utilizador a superadmin (substitua o email):
-- INSERT INTO public.user_roles (user_id, role_id)
-- SELECT p.id, r.id
-- FROM public.profiles p
-- CROSS JOIN public.roles r
-- WHERE p.id = (SELECT id FROM auth.users WHERE email = 'seu@email.com')
--   AND r.code = 'superadmin'
-- ON CONFLICT DO NOTHING;
