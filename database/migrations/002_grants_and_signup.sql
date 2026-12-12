-- KwanzaPay — permissões + trigger de perfil no registo
-- Executar no SQL Editor do Supabase (corrige "permission denied" no signup)

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;

-- Perfil criado automaticamente quando nasce um utilizador Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1), 'Utilizador')
  )
  ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE PROCEDURE public.handle_new_user();

-- Políticas necessárias para o cliente autenticado
DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS merchants_insert_authenticated ON public.merchants;
CREATE POLICY merchants_insert_authenticated ON public.merchants
  FOR INSERT TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS merchant_members_insert_own ON public.merchant_members;
CREATE POLICY merchant_members_insert_own ON public.merchant_members
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS applications_insert_member ON public.applications;
CREATE POLICY applications_insert_member ON public.applications
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.merchant_members mm
      WHERE mm.merchant_id = applications.merchant_id
        AND mm.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS api_keys_select_member ON public.api_keys;
CREATE POLICY api_keys_select_member ON public.api_keys
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.applications a
      JOIN public.merchant_members mm ON mm.merchant_id = a.merchant_id
      WHERE a.id = api_keys.application_id
        AND mm.user_id = auth.uid()
    )
  );
