-- Comptes des jeunes : e-mail + pseudo + mot de passe, ou connexion Google.
CREATE TABLE comptes (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email                  TEXT NOT NULL CHECK (char_length(email) <= 254),
  pseudo                 TEXT NOT NULL CHECK (char_length(pseudo) BETWEEN 2 AND 40),
  mot_de_passe_hash      TEXT,
  google_id              TEXT UNIQUE,
  cree_le                TIMESTAMPTZ NOT NULL DEFAULT now(),
  derniere_connexion_le  TIMESTAMPTZ,
  CHECK (mot_de_passe_hash IS NOT NULL OR google_id IS NOT NULL)
);
CREATE UNIQUE INDEX comptes_email_idx ON comptes (lower(email));

-- Sessions : seul le SHA-256 du jeton du cookie est stocké.
CREATE TABLE sessions_comptes (
  id                    TEXT PRIMARY KEY CHECK (char_length(id) = 64),
  compte_id             UUID NOT NULL REFERENCES comptes (id) ON DELETE CASCADE,
  cree_le               TIMESTAMPTZ NOT NULL DEFAULT now(),
  expire_le             TIMESTAMPTZ NOT NULL,
  derniere_activite_le  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX sessions_comptes_compte_idx ON sessions_comptes (compte_id);
CREATE INDEX sessions_comptes_expire_idx ON sessions_comptes (expire_le);

-- Liens « mot de passe oublié » : seul le SHA-256 du jeton envoyé par e-mail est stocké.
CREATE TABLE reinitialisations_comptes (
  id         TEXT PRIMARY KEY CHECK (char_length(id) = 64),
  compte_id  UUID NOT NULL REFERENCES comptes (id) ON DELETE CASCADE,
  expire_le  TIMESTAMPTZ NOT NULL
);
CREATE INDEX reinitialisations_comptes_expire_idx ON reinitialisations_comptes (expire_le);

-- Ce que la personne garde dans Mon espace : une ligne par type (météo, écrits, favoris).
CREATE TABLE donnees_comptes (
  compte_id   UUID NOT NULL REFERENCES comptes (id) ON DELETE CASCADE,
  cle         TEXT NOT NULL CHECK (cle IN ('meteo', 'ecrits', 'favoris')),
  valeur      JSONB NOT NULL,
  modifie_le  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (compte_id, cle)
);

-- Les questions privées appartiennent à un compte (plus de code de suivi pour les nouvelles).
ALTER TABLE questions_confidentielles
  ALTER COLUMN code_suivi_hash DROP NOT NULL,
  ADD COLUMN compte_id UUID REFERENCES comptes (id) ON DELETE CASCADE;
CREATE INDEX questions_confidentielles_compte_idx ON questions_confidentielles (compte_id, cree_le DESC);
