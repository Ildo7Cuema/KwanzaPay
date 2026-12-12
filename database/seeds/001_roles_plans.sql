-- Seeds iniciais: roles, permissões e planos comerciais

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
