-- Base de données NaamouApps : comptes, essai, Pro, codes d'activation
CREATE TABLE IF NOT EXISTS users (
  id            BIGSERIAL PRIMARY KEY,
  login         TEXT UNIQUE NOT NULL,           -- e-mail ou téléphone
  name          TEXT DEFAULT '',
  pass_hash     TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  trial_ends_at TIMESTAMPTZ NOT NULL,           -- fin des 10 jours sans pub
  pro_until     TIMESTAMPTZ                      -- fin de l'abonnement Pro (NULL = pas Pro)
);

-- Codes d'activation : tu en génères, tu les remets au client après paiement Mobile Money
CREATE TABLE IF NOT EXISTS activation_codes (
  code       TEXT PRIMARY KEY,
  months     INT NOT NULL DEFAULT 12,           -- durée ajoutée (12 mois par défaut)
  note       TEXT DEFAULT '',                   -- ex. "Orange Money 04/12 - Mamadou"
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  used_by    BIGINT REFERENCES users(id),
  used_at    TIMESTAMPTZ
);

-- Journal des paiements/activations (pour ton suivi)
CREATE TABLE IF NOT EXISTS activations (
  id         BIGSERIAL PRIMARY KEY,
  user_id    BIGINT REFERENCES users(id),
  code       TEXT,
  months     INT,
  at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Offres, appareils et entreprises (ajouts v2)
ALTER TABLE users ADD COLUMN IF NOT EXISTS plan TEXT NOT NULL DEFAULT 'gratuit';   -- gratuit | pro | entreprise
ALTER TABLE users ADD COLUMN IF NOT EXISTS devices JSONB NOT NULL DEFAULT '[]'::jsonb; -- appareils enregistrés (max selon l'offre)
ALTER TABLE users ADD COLUMN IF NOT EXISTS org_id BIGINT;                           -- entreprise de rattachement
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT false;  -- administrateur de la plateforme
ALTER TABLE activation_codes ADD COLUMN IF NOT EXISTS plan TEXT NOT NULL DEFAULT 'pro'; -- offre que le code active

CREATE TABLE IF NOT EXISTS orgs (
  id         BIGSERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  owner_id   BIGINT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Bannières vendues par toi-même (pub maison), affichées aux visiteurs non-Pro
CREATE TABLE IF NOT EXISTS ads (
  id         BIGSERIAL PRIMARY KEY,
  title      TEXT DEFAULT '',
  image      TEXT DEFAULT '',          -- URL de l'image (ou vide = bannière texte)
  link       TEXT DEFAULT '',          -- où va le clic (site, WhatsApp...)
  advertiser TEXT DEFAULT '',          -- annonceur (ta note : qui a payé)
  active     BOOLEAN NOT NULL DEFAULT true,
  starts     TIMESTAMPTZ,
  ends       TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
