# API NaamouApps — installation sur le VPS Hostinger

Gère les comptes, l'essai de 10 jours, le statut Pro et les codes d'activation.
Le site (naamouapps.com) reste servi comme avant ; cette API tourne à côté, sur le VPS.

## 1. Prérequis sur le VPS (une seule fois)
```bash
sudo apt update
sudo apt install -y nodejs npm postgresql
sudo npm install -g pm2
```

## 2. Base de données
```bash
sudo -u postgres psql -c "CREATE USER naamou WITH PASSWORD 'UN_MOT_DE_PASSE_FORT';"
sudo -u postgres psql -c "CREATE DATABASE naamou OWNER naamou;"
```

## 3. Récupérer le code et installer
```bash
cd /opt && git clone https://github.com/naamoutech/naamouapps.git
cd naamouapps/server && npm install
```

## 4. Réglages (fichier .env dans server/)
```
DATABASE_URL=postgresql://naamou:UN_MOT_DE_PASSE_FORT@localhost:5432/naamou
JWT_SECRET=mettre_une_longue_phrase_secrete_aleatoire
ADMIN_KEY=une_cle_admin_secrete_connue_de_toi_seul
PORT=8080
TRIAL_DAYS=10
CORS_ORIGIN=https://naamouapps.com
# Administrateur créé automatiquement par init-db (identifiants connus de toi seul) :
ADMIN_LOGIN=contact@naamougroup.com
ADMIN_PASSWORD=TON_MOT_DE_PASSE_ADMIN
```
> `init-db` crée (ou met à jour) le compte **administrateur** avec `ADMIN_LOGIN` / `ADMIN_PASSWORD` : offre Entreprise, `is_admin = true`. Garde ce fichier `.env` privé (il est ignoré par git).

## 5. Créer les tables puis démarrer
```bash
set -a && . ./.env && set +a
npm run init-db
pm2 start index.js --name naamou-api
pm2 save && pm2 startup   # pour redémarrer tout seul après reboot
```

## 6. Mettre l'API en HTTPS (sous-domaine api.naamouapps.com)
- Créer un enregistrement DNS `api` qui pointe vers l'IP du VPS.
- Mettre un reverse proxy (Nginx ou Caddy) qui envoie api.naamouapps.com vers http://localhost:8080, avec un certificat Let's Encrypt (gratuit).

## 7. Générer des codes Pro (après un paiement Mobile Money)
```bash
curl -X POST https://api.naamouapps.com/admin/codes \
  -H "X-Admin-Key: TA_CLE_ADMIN" -H "Content-Type: application/json" \
  -d '{"count":5,"months":12,"note":"Orange Money - lot du 04/12"}'
```
Tu remets un code au client ; il l'entre dans « Passer à Pro » et son compte devient Pro 12 mois.

## Mettre à jour l'API plus tard
```bash
cd /opt/naamouapps && git pull && cd server && npm install && pm2 restart naamou-api
```

## 8. Activer le Tableau de bord (mesure d'audience)
La mesure est **anonyme** (sans cookie). Pour que le site envoie les vues à ton API :
1. Au **build du site** (Hostinger), définis la variable : `NEXT_PUBLIC_API_BASE=https://api.naamouapps.com`
2. Redéploie le site. À partir de là, chaque visite/outil est compté sur **ton** serveur.
3. Va sur `naamouapps.com/tableau-de-bord`, saisis l'adresse de l'API et ta **clé admin** (`ADMIN_KEY`) : visiteurs, pages vues, outils les plus utilisés, mobile/ordinateur, par jour.
> En attendant, les visiteurs sont déjà visibles dans ton **hPanel Hostinger** (statistiques du site).

## 9. Envoi automatique de la Boîte à idées (facultatif)
Les messages sont toujours **enregistrés** en base (table `feedback`, visibles via `/admin/feedback`). Pour les recevoir **par e-mail automatiquement**, ajoute au `.env` :
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=naamoutech1@gmail.com
SMTP_PASS=mot_de_passe_application_gmail   # "mot de passe d'application" Google, pas ton mot de passe habituel
FEEDBACK_TO=contact@naamougroup.com
```
Sans ces variables, les messages sont seulement enregistrés (pas d'e-mail). `npm install` installe la dépendance d'envoi.

## Résumé des routes
- POST /auth/signup, POST /auth/login, GET /me
- POST /pro/redeem (activer un code)
- POST /track (mesure anonyme, public)
- POST /admin/codes, GET /admin/codes, GET /admin/stats, GET /admin/analytics (protégées par X-Admin-Key)
