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
-- Réinitialisation du mot de passe par code (migration sans erreur si déjà présent)
ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_code    TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_expires TIMESTAMPTZ;
-- État du compte : actif | resilie | suspendu
ALTER TABLE users ADD COLUMN IF NOT EXISTS state TEXT NOT NULL DEFAULT 'actif';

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

-- Mesure d'audience (anonyme, sans cookie) : vues de pages et d'outils, visiteurs, appareils
CREATE TABLE IF NOT EXISTS analytics_views (
  day   DATE NOT NULL,
  path  TEXT NOT NULL,                 -- chemin de la page ou slug de l'outil
  kind  TEXT NOT NULL DEFAULT 'page',  -- 'page' | 'tool'
  views BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (day, path, kind)
);
CREATE TABLE IF NOT EXISTS analytics_device (
  day    DATE NOT NULL,
  device TEXT NOT NULL,                -- 'mobile' | 'desktop'
  cnt    BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (day, device)
);
CREATE TABLE IF NOT EXISTS analytics_visits (
  day      DATE PRIMARY KEY,
  visitors BIGINT NOT NULL DEFAULT 0
);
-- Déduplication des visiteurs du jour (identifiant anonyme généré par le navigateur, pas de donnée personnelle)
CREATE TABLE IF NOT EXISTS analytics_seen (
  day DATE NOT NULL,
  vid TEXT NOT NULL,
  PRIMARY KEY (day, vid)
);

-- Boîte à idées : messages des utilisateurs (remarques, propositions d'outils)
CREATE TABLE IF NOT EXISTS feedback (
  id         BIGSERIAL PRIMARY KEY,
  type       TEXT DEFAULT '',
  name       TEXT DEFAULT '',
  email      TEXT DEFAULT '',
  message    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Validation du compte à l'inscription (lien de validation + activation par l'admin)
ALTER TABLE users ADD COLUMN IF NOT EXISTS validated      BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS validate_token TEXT;

-- Barre promo du haut : messages/pubs produits gérés par l'admin (contenu dynamique, défilant)
CREATE TABLE IF NOT EXISTS promos (
  id         BIGSERIAL PRIMARY KEY,
  text       TEXT NOT NULL,            -- nom du produit / message (ex. « Orange Nola Fun »)
  link       TEXT DEFAULT '',          -- lien au clic (site, WhatsApp…) ; vide = non cliquable
  price      TEXT DEFAULT '',          -- prix actuel (ex. « 400 000 GNF »)
  old_price  TEXT DEFAULT '',          -- ancien prix barré (ex. « 800 000 GNF »)
  cta        TEXT DEFAULT 'Souscrire',   -- libellé du bouton
  active     BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Migration pour les bases déjà créées (sans erreur si la colonne existe)
ALTER TABLE promos ADD COLUMN IF NOT EXISTS price     TEXT DEFAULT '';
ALTER TABLE promos ADD COLUMN IF NOT EXISTS old_price TEXT DEFAULT '';
ALTER TABLE promos ADD COLUMN IF NOT EXISTS cta       TEXT DEFAULT 'Acheter';
