-- ════════════════════════════════════════════════════════════════════════════
-- Sécurité : le drapeau admin passe de user_metadata à app_metadata
-- ════════════════════════════════════════════════════════════════════════════
-- user_metadata (raw_user_meta_data) est modifiable par l'utilisateur lui-même
-- via supabase.auth.updateUser({ data: { is_admin: true } }) : n'importe quel
-- compte pouvait donc se déclarer admin. app_metadata (raw_app_meta_data) n'est
-- modifiable que côté serveur (service_role / SQL).
--
-- ⚠ Après application : l'admin doit se déconnecter / se reconnecter pour que
--   son JWT contienne app_metadata.is_admin.

-- ── 1. is_admin_user() lit désormais app_metadata ───────────────────────────
CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN coalesce((auth.jwt() -> 'app_metadata' ->> 'is_admin')::boolean, false);
END;
$$;

-- ── 2. Anciennes policies "profiles" basées sur raw_user_meta_data ──────────
DO $$
BEGIN
  IF to_regclass('public.profiles') IS NOT NULL THEN
    DROP POLICY IF EXISTS "Admin can view all profiles"   ON public.profiles;
    DROP POLICY IF EXISTS "Admin can update all profiles" ON public.profiles;

    CREATE POLICY "Admin can view all profiles" ON public.profiles
      FOR SELECT USING (public.is_admin_user());

    CREATE POLICY "Admin can update all profiles" ON public.profiles
      FOR UPDATE USING (public.is_admin_user());
  END IF;
END $$;

-- ── 3. Compte administrateur : drapeau dans app_metadata ────────────────────
DO $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE auth.users
  SET    raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"is_admin": true}'::jsonb
  WHERE  lower(email) = 'muhammadsamb@gmail.com';

  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count = 0 THEN
    -- Échec volontaire : sans ce compte, plus personne n'aurait accès à l'admin.
    RAISE EXCEPTION 'Compte admin introuvable : migration annulée';
  END IF;
END $$;

-- ── 4. Retirer is_admin de user_metadata pour TOUS les comptes ──────────────
-- (supprime aussi un éventuel drapeau que quelqu'un se serait attribué)
UPDATE auth.users
SET    raw_user_meta_data = raw_user_meta_data - 'is_admin'
WHERE  raw_user_meta_data ? 'is_admin';

-- ════════════════════════════════════════════════════════════════════════════
-- Parcours employé : lecture de la fiche de leur hôtel
-- ════════════════════════════════════════════════════════════════════════════
-- Les employés pouvaient lire/écrire public.clients (employees_access_clients)
-- mais PAS la ligne public.hotels de leur établissement (nom, téléphone, logo),
-- nécessaire au tableau de bord et aux fiches de contrôle PDF.
--
-- Une policy hotels → hotel_employees directe provoquerait une récursion RLS
-- (owners_manage_employees lit hotels). La fonction SECURITY DEFINER ci-dessous
-- lit hotel_employees sans repasser par les policies.

CREATE OR REPLACE FUNCTION public.employee_hotel_ids()
RETURNS SETOF UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT hotel_id
  FROM   public.hotel_employees
  WHERE  user_id = auth.uid()
    AND  status  = 'active'
$$;

REVOKE ALL ON FUNCTION public.employee_hotel_ids() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.employee_hotel_ids() TO authenticated;

DROP POLICY IF EXISTS "Employees can view their hotel" ON public.hotels;
CREATE POLICY "Employees can view their hotel" ON public.hotels
  FOR SELECT USING (id IN (SELECT public.employee_hotel_ids()));
