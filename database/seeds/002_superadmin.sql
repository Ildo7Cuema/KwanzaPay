-- Seed de referência do Superadmin
-- A password NÃO pode ser definida em SQL puro (Auth).
-- Preferir: node backend/scripts/seed-superadmin.js
--
-- Conta:
--   email: ildocuema@gmail.com
--   password: Ildo7..Marques
--   papel: superadmin
--
-- Se o utilizador Auth já existir, pode apenas promover o papel:

INSERT INTO public.roles (code, name, description) VALUES
  ('superadmin', 'Super Administrador', 'Acesso total à plataforma KwanzaPay'),
  ('admin', 'Administrador', 'Controlo global da plataforma')
ON CONFLICT (code) DO NOTHING;

-- Promoção (só funciona depois do utilizador existir em auth.users):
-- INSERT INTO public.user_roles (user_id, role_id)
-- SELECT u.id, r.id
-- FROM auth.users u
-- CROSS JOIN public.roles r
-- WHERE u.email = 'ildocuema@gmail.com'
--   AND r.code = 'superadmin'
-- ON CONFLICT DO NOTHING;
