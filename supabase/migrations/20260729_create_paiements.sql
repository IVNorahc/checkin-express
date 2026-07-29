-- Table de suivi des paiements manuels
-- Accès réservé au service_role (via edge function admin-api)
-- Exécuter dans Supabase SQL Editor → https://supabase.com/dashboard

CREATE TABLE IF NOT EXISTS paiements (
  id            uuid         DEFAULT gen_random_uuid() PRIMARY KEY,
  hotel_id      uuid         NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
  montant       integer      NOT NULL CHECK (montant > 0),
  date_paiement date         NOT NULL,
  periode_debut date         NOT NULL,
  periode_fin   date         NOT NULL CHECK (periode_fin >= periode_debut),
  moyen         text         NOT NULL CHECK (moyen IN ('Wave', 'Orange Money', 'Virement', 'Espèces', 'Autre')),
  reference     text,
  note          text,
  created_at    timestamptz  NOT NULL DEFAULT now()
);

ALTER TABLE paiements ENABLE ROW LEVEL SECURITY;

-- Aucune politique publique : seul le service_role (clé secrète utilisée
-- par l'edge function admin-api) peut lire/écrire cette table.
-- Si vous souhaitez accéder depuis le SQL Editor avec un compte admin,
-- décommentez la politique ci-dessous et remplacez par votre user_id.
-- CREATE POLICY "admin_rls_paiements" ON paiements FOR ALL
--   USING ((auth.jwt() -> 'user_metadata' ->> 'is_admin')::boolean = true)
--   WITH CHECK ((auth.jwt() -> 'user_metadata' ->> 'is_admin')::boolean = true);

CREATE INDEX IF NOT EXISTS paiements_hotel_id_idx    ON paiements (hotel_id);
CREATE INDEX IF NOT EXISTS paiements_date_idx        ON paiements (date_paiement);
CREATE INDEX IF NOT EXISTS paiements_periode_fin_idx ON paiements (periode_fin);
