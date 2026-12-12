-- ============================================================================
-- Essai gratuit 7 jours + abonnements Starter / Business
-- ----------------------------------------------------------------------------
-- * ocr_scans_limit       : quota de scans de la période (NULL = illimité)
-- * ocr_scans_period_*    : compteur de la période en cours (essai entier,
--                           puis mois calendaire pour les plans payants)
-- * ocr_scans_used        : reste le compteur cumulé (affiché dans l'admin)
-- * Trigger de garde      : un client (rôle authenticated) ne peut ni choisir
--                           son plan à la création, ni modifier ses colonnes
--                           de facturation ensuite. Admin, service_role
--                           (webhook, admin-api) et fonctions SECURITY DEFINER
--                           ne sont pas concernés.
-- * check_scan_access()   : contrôle (et consommation) d'un scan OCR, bascule
--                           les essais échus en 'expired'.
-- ============================================================================

-- ── Colonnes ────────────────────────────────────────────────────────────────
ALTER TABLE public.hotels
  ADD COLUMN IF NOT EXISTS ocr_scans_limit integer DEFAULT 50,
  ADD COLUMN IF NOT EXISTS ocr_scans_period_used integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ocr_scans_period_start timestamptz NOT NULL DEFAULT now();

-- Les hôtels existants : quota selon leur plan actuel
UPDATE public.hotels SET ocr_scans_limit = CASE
    WHEN subscription_status = 'trial'   THEN 50
    WHEN subscription_status = 'starter' THEN 500
    WHEN subscription_status IN ('expired', 'suspended') THEN 0
    ELSE NULL  -- business, active, unique : illimité
  END;

-- Un seul établissement par compte propriétaire (le code fait .single() sur user_id)
CREATE UNIQUE INDEX IF NOT EXISTS hotels_user_id_unique ON public.hotels (user_id);

-- ── Garde des colonnes de facturation ───────────────────────────────────────
CREATE OR REPLACE FUNCTION public.hotels_guard_billing()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Seules les requêtes clientes (PostgREST, rôle authenticated/anon) sont
  -- contraintes. Les fonctions SECURITY DEFINER s'exécutent sous leur
  -- propriétaire, le webhook et admin-api sous service_role.
  IF current_user NOT IN ('authenticated', 'anon') OR public.is_admin_user() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.subscription_status    := 'trial';
    NEW.status                 := 'active';
    NEW.trial_start            := now();
    NEW.trial_end              := now() + interval '7 days';
    NEW.ocr_scans_limit        := 50;
    NEW.ocr_scans_used         := 0;
    NEW.ocr_scans_period_used  := 0;
    NEW.ocr_scans_period_start := now();
  ELSE
    NEW.user_id                := OLD.user_id;
    NEW.subscription_status    := OLD.subscription_status;
    NEW.status                 := OLD.status;
    NEW.trial_start            := OLD.trial_start;
    NEW.trial_end              := OLD.trial_end;
    NEW.ocr_scans_limit        := OLD.ocr_scans_limit;
    NEW.ocr_scans_used         := OLD.ocr_scans_used;
    NEW.ocr_scans_period_used  := OLD.ocr_scans_period_used;
    NEW.ocr_scans_period_start := OLD.ocr_scans_period_start;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS hotels_guard_billing ON public.hotels;
CREATE TRIGGER hotels_guard_billing
  BEFORE INSERT OR UPDATE ON public.hotels
  FOR EACH ROW EXECUTE FUNCTION public.hotels_guard_billing();

-- ── Contrôle d'accès au scan OCR ────────────────────────────────────────────
-- p_consume = false : simple vérification (Dashboard, page Scan, avant l'appel Vision)
-- p_consume = true  : vérifie puis décompte un scan (après un OCR réussi)
CREATE OR REPLACE FUNCTION public.check_scan_access(p_consume boolean DEFAULT false)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_hotel_id uuid;
  h public.hotels%ROWTYPE;
  v_remaining integer;
BEGIN
  IF v_uid IS NULL THEN
    RETURN json_build_object('allowed', false, 'reason', 'unauthenticated');
  END IF;

  SELECT id INTO v_hotel_id FROM public.hotels WHERE user_id = v_uid LIMIT 1;
  IF v_hotel_id IS NULL THEN
    SELECT hotel_id INTO v_hotel_id FROM public.hotel_employees
     WHERE user_id = v_uid AND status = 'active' LIMIT 1;
  END IF;
  IF v_hotel_id IS NULL THEN
    RETURN json_build_object('allowed', false, 'reason', 'no_hotel');
  END IF;

  SELECT * INTO h FROM public.hotels WHERE id = v_hotel_id FOR UPDATE;

  -- Essai échu → expired
  IF h.subscription_status = 'trial' AND (h.trial_end IS NULL OR h.trial_end <= now()) THEN
    UPDATE public.hotels SET subscription_status = 'expired', ocr_scans_limit = 0
     WHERE id = h.id RETURNING * INTO h;
  END IF;

  -- Plans payants : remise à zéro du compteur à chaque nouveau mois
  IF h.subscription_status NOT IN ('trial', 'expired', 'suspended')
     AND date_trunc('month', h.ocr_scans_period_start) < date_trunc('month', now()) THEN
    UPDATE public.hotels SET ocr_scans_period_used = 0, ocr_scans_period_start = now()
     WHERE id = h.id RETURNING * INTO h;
  END IF;

  IF h.status IN ('suspended', 'disabled') OR h.subscription_status = 'suspended' THEN
    RETURN json_build_object('allowed', false, 'reason', 'suspended', 'plan', h.subscription_status);
  END IF;
  IF h.subscription_status = 'expired' THEN
    RETURN json_build_object('allowed', false, 'reason', 'expired', 'plan', h.subscription_status,
                             'trial_end', h.trial_end);
  END IF;
  IF h.ocr_scans_limit IS NOT NULL AND h.ocr_scans_period_used >= h.ocr_scans_limit THEN
    RETURN json_build_object('allowed', false, 'reason', 'quota', 'plan', h.subscription_status,
                             'used', h.ocr_scans_period_used, 'limit', h.ocr_scans_limit);
  END IF;

  IF p_consume THEN
    UPDATE public.hotels
       SET ocr_scans_period_used = ocr_scans_period_used + 1,
           ocr_scans_used = coalesce(ocr_scans_used, 0) + 1
     WHERE id = h.id RETURNING * INTO h;
  END IF;

  v_remaining := CASE WHEN h.ocr_scans_limit IS NULL THEN NULL
                      ELSE greatest(h.ocr_scans_limit - h.ocr_scans_period_used, 0) END;

  RETURN json_build_object('allowed', true, 'reason', null, 'plan', h.subscription_status,
                           'used', h.ocr_scans_period_used, 'limit', h.ocr_scans_limit,
                           'remaining', v_remaining, 'trial_end', h.trial_end);
END;
$$;

REVOKE ALL ON FUNCTION public.check_scan_access(boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_scan_access(boolean) TO authenticated;
