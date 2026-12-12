-- ════════════════════════════════════════════════════════════════════════════
-- Suppression des accès codés en dur sur public.hotels
-- ════════════════════════════════════════════════════════════════════════════
-- Ces policies (créées hors dépôt) accordaient lecture / modification /
-- SUPPRESSION de tous les hôtels à un email et à un UUID codés en dur.
-- Au 2026-12-12 aucun compte n'existe pour cet email ni cet UUID : quiconque
-- aurait créé un compte avec cet email aurait obtenu un accès total.
--
-- Les accès légitimes restent couverts par :
--   - "Hotels can read own data" / "Users can update own hotel"  (propriétaire)
--   - "Employees can view their hotel"                            (employés)
--   - la clé service_role côté serveur (edge function admin-api)  (admin)

DROP POLICY IF EXISTS "Admin delete all hotels" ON public.hotels;
DROP POLICY IF EXISTS "Admin read all hotels"   ON public.hotels;
DROP POLICY IF EXISTS "Admin update all hotels" ON public.hotels;
DROP POLICY IF EXISTS "View hotels policy"      ON public.hotels;

-- Lecture seule pour l'admin (app_metadata.is_admin) : nécessaire au temps
-- réel du tableau de bord admin (postgres_changes sur public.hotels).
-- Les écritures admin passent par admin-api (service_role).
DROP POLICY IF EXISTS "Admins can view all hotels" ON public.hotels;
CREATE POLICY "Admins can view all hotels" ON public.hotels
  FOR SELECT USING (public.is_admin_user());
