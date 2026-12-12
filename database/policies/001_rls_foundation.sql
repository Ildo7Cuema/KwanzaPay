-- RLS foundation — multi-tenant isolation

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchant_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_endpoints ENABLE ROW LEVEL SECURITY;

-- Perfil: o utilizador só vê/edita o próprio perfil
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Members: utilizador vê memberships próprias
CREATE POLICY merchant_members_select_own ON public.merchant_members
  FOR SELECT USING (user_id = auth.uid());

-- Merchants: apenas merchants onde o utilizador é membro
CREATE POLICY merchants_select_member ON public.merchants
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.merchant_members mm
      WHERE mm.merchant_id = merchants.id AND mm.user_id = auth.uid()
    )
  );

-- Applications: via membership no merchant
CREATE POLICY applications_select_member ON public.applications
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.merchant_members mm
      WHERE mm.merchant_id = applications.merchant_id AND mm.user_id = auth.uid()
    )
  );

CREATE POLICY payments_select_member ON public.payments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.merchant_members mm
      WHERE mm.merchant_id = payments.merchant_id AND mm.user_id = auth.uid()
    )
  );

-- Nota: escritas privilegiadas e operações financeiras ocorrem via backend (service role).
