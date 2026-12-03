# NaamouApps — mise en ligne (phase 1)

Le site est 100 % statique : le dossier `out/` suffit, pas besoin de Node.js sur le serveur.

## Tester sur ton ordinateur
Dézippe `naamouapps-site.zip` puis, dans ce dossier : `npx serve .` et ouvre http://localhost:3000

## Mettre en ligne sur le VPS Hostinger (Nginx)
1. Copier le contenu de `out/` dans `/var/www/naamouapps` (scp ou gestionnaire de fichiers).
2. Fichier `/etc/nginx/sites-available/naamouapps` :

```
server {
  server_name naamouapps.com www.naamouapps.com;
  root /var/www/naamouapps;
  index index.html;
  location / { try_files $uri $uri/ $uri.html =404; }
  location ~* \.(js|css|png|svg|mjs|woff2)$ { expires 30d; add_header Cache-Control "public"; }
}
```
3. `ln -s /etc/nginx/sites-available/naamouapps /etc/nginx/sites-enabled/ && nginx -t && systemctl reload nginx`
4. HTTPS : `certbot --nginx -d naamouapps.com -d www.naamouapps.com`
5. DNS du domaine : enregistrement A `@` et `www` vers l'IP du VPS.

## Ajouter un outil
1. Une entrée dans `src/lib/tools.ts`
2. Un module dans `src/tools/MonOutil.tsx`
3. Une ligne dans `src/components/ToolShell.tsx`
4. `npm run build` → recopier `out/`
