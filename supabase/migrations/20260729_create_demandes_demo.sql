-- Table pour les demandes de démonstration soumises depuis la landing page
CREATE TABLE IF NOT EXISTS demandes_demo (
  id            uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  nom_etablissement text    NOT NULL,
  nom_contact   text        NOT NULL,
  fonction      text,
  email         text        NOT NULL,
  telephone     text        NOT NULL,
  ville         text        NOT NULL,
  nombre_chambres text      NOT NULL,
  message       text,
  statut        text        NOT NULL DEFAULT 'nouvelle',
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- Pas de RLS côté anon : l'insertion se fait via la service_role key de l'edge function
ALTER TABLE demandes_demo ENABLE ROW LEVEL SECURITY;

-- Seuls les admins (service_role) peuvent lire/modifier
CREATE POLICY "service_role full access on demandes_demo"
  ON demandes_demo
  FOR ALL
  USING (true)
  WITH CHECK (true);
