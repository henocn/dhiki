-- Sessions du back-office : seul le SHA-256 du jeton du cookie est stocké, jamais le jeton lui-même.
CREATE TABLE sessions_admin (
  id                    TEXT PRIMARY KEY CHECK (char_length(id) = 64),
  utilisateur_id        INTEGER NOT NULL REFERENCES utilisateurs_backoffice (id) ON DELETE CASCADE,
  cree_le               TIMESTAMPTZ NOT NULL DEFAULT now(),
  expire_le             TIMESTAMPTZ NOT NULL,
  derniere_activite_le  TIMESTAMPTZ NOT NULL DEFAULT now(),
  user_agent            TEXT CHECK (char_length(user_agent) <= 200)
);
CREATE INDEX sessions_admin_utilisateur_idx ON sessions_admin (utilisateur_id);
CREATE INDEX sessions_admin_expire_idx ON sessions_admin (expire_le);

-- Compteur « Cet article m'a été utile » et mise en avant sur la page d'accueil.
ALTER TABLE articles
  ADD COLUMN nb_utiles  INTEGER NOT NULL DEFAULT 0 CHECK (nb_utiles >= 0),
  ADD COLUMN en_vedette BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX articles_vedette_idx ON articles (en_vedette) WHERE en_vedette;

-- Mot de passe temporaire (création par la CLI ou réinitialisation) : changement imposé à la connexion.
ALTER TABLE utilisateurs_backoffice
  ADD COLUMN mot_de_passe_a_changer BOOLEAN NOT NULL DEFAULT false;
