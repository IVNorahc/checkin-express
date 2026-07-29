-- Fix: rendre phone optionnel (bloquait les auto-insertions sans telephone)
ALTER TABLE hotels ALTER COLUMN phone DROP NOT NULL;

-- Ajouter les colonnes manquantes (idempotent)
ALTER TABLE hotels ADD COLUMN IF NOT EXISTS trial_start TIMESTAMPTZ;
ALTER TABLE hotels ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';

-- Remplir trial_start pour les lignes existantes
UPDATE hotels SET trial_start = created_at WHERE trial_start IS NULL;

-- Trigger function: cree l'hotel automatiquement quand l'email est confirme
-- SECURITY DEFINER = s'execute en tant que proprietaire de la fonction (bypass RLS)
-- SET search_path = public = evite les attaques de schema injection
CREATE OR REPLACE FUNCTION public.handle_email_confirmed()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name TEXT;
  v_id   UUID;
BEGIN
  -- Ne declencher que quand email_confirmed_at passe de NULL a non-NULL
  IF (TG_OP = 'INSERT' AND NEW.email_confirmed_at IS NOT NULL)
  OR (TG_OP = 'UPDATE' AND OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL)
  THEN
    v_name := NEW.raw_user_meta_data->>'hotel_name';

    -- Creer l'hotel uniquement si le nom est present dans les metadonnees
    IF v_name IS NOT NULL AND trim(v_name) != '' THEN

      -- Verifier qu'aucun hotel n'existe deja pour cet utilisateur
      SELECT id INTO v_id FROM public.hotels WHERE user_id = NEW.id LIMIT 1;

      IF v_id IS NULL THEN
        BEGIN
          INSERT INTO public.hotels (
            user_id,
            hotel_name,
            subscription_status,
            trial_start,
            trial_end,
            status
          ) VALUES (
            NEW.id,
            trim(v_name),
            'trial',
            NOW(),
            NOW() + INTERVAL '7 days',
            'active'
          );
        EXCEPTION WHEN OTHERS THEN
          -- Ne pas faire echouer la confirmation email si l'hotel ne peut pas etre cree
          NULL;
        END;
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Supprimer le trigger s'il existe deja (permet de re-executer ce script)
DROP TRIGGER IF EXISTS on_email_confirmed ON auth.users;

-- Creer le trigger sur la table auth.users
CREATE TRIGGER on_email_confirmed
  AFTER INSERT OR UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_email_confirmed();
