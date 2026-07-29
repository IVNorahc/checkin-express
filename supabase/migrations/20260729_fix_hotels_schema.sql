-- Correction du schéma hotels pour l'inscription libre en self-service
-- À exécuter dans Supabase SQL Editor

-- 1. Rendre phone facultatif (l'inscription ne collecte pas le téléphone)
ALTER TABLE hotels ALTER COLUMN phone DROP NOT NULL;

-- 2. Ajouter trial_start si la colonne n'existe pas encore
--    (utilisée par Register/ConfirmEmail pour horodater le début de l'essai)
ALTER TABLE hotels ADD COLUMN IF NOT EXISTS trial_start TIMESTAMPTZ;

-- 3. Ajouter status avec valeur par défaut 'active' si absent
--    (utilisée par AdminDashboard pour Suspendre / Réactiver)
ALTER TABLE hotels ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';

-- 4. Initialiser trial_start pour les hôtels existants qui en sont dépourvus
UPDATE hotels
  SET trial_start = created_at
  WHERE trial_start IS NULL;
