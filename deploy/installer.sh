#!/usr/bin/env bash
# Préparation du serveur (une seule fois) : bash deploy/installer.sh
# - crée backend/.env (sans jamais écraser un .env existant)
# - crée et active le site nginx dhiki.dekaeditions.tg + le sous-domaine admin (même build, route /admin)
set -euo pipefail

DOMAINE="dhiki.dekaeditions.tg"
DOMAINE_ADMIN="admin.${DOMAINE}"
PORT_API=3004
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
NGINX_DISPO="/etc/nginx/sites-available/${DOMAINE}"
NGINX_ACTIF="/etc/nginx/sites-enabled/${DOMAINE}"
NGINX_SECURITE="/etc/nginx/snippets/dhiki-securite.conf"

# Affiche une étape en couleur.
etape() { printf '\n\033[1;33m==> %s\033[0m\n' "$1"; }

etape "Fichier backend/.env"
if [ -f "$APP_DIR/backend/.env" ]; then
  echo "backend/.env existe déjà : il n'est pas modifié."
else
  cp "$APP_DIR/backend/.env.example" "$APP_DIR/backend/.env"
  SECRET="$(node -e 'console.log(require("crypto").randomBytes(48).toString("hex"))')"
  sed -i \
    -e "s|^NODE_ENV=.*|NODE_ENV=production|" \
    -e "s|^PORT=.*|PORT=${PORT_API}|" \
    -e "s|^FRONTEND_ORIGIN=.*|FRONTEND_ORIGIN=https://${DOMAINE}|" \
    -e "s|^PGUSER=.*|PGUSER=dhiki|" \
    -e "s|^SESSION_SECRET=.*|SESSION_SECRET=${SECRET}|" \
    "$APP_DIR/backend/.env"
  chmod 600 "$APP_DIR/backend/.env"
  echo "backend/.env créé : il reste à renseigner PGPASSWORD (et ANTHROPIC_API_KEY pour l'assistant IA)."
fi

etape "En-têtes de sécurité (${NGINX_SECURITE})"
sudo mkdir -p "$(dirname "$NGINX_SECURITE")"
sudo tee "$NGINX_SECURITE" >/dev/null <<'SECU'
# Inclus dans chaque location : nginx n'hérite pas des add_header du bloc server quand une location en définit.
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "DENY" always;
# no-referrer : le site d'arrivée ne sait jamais que la personne venait de DHIKI (bouton « Quitter ce site »).
add_header Referrer-Policy "no-referrer" always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=(), interest-cohort=()" always;
SECU

etape "Configuration nginx (${NGINX_DISPO})"
sudo tee "$NGINX_DISPO" >/dev/null <<NGINX
# Bloc commun aux deux domaines : API, assistant IA en streaming, fichiers statiques.
map $host $dhiki_robots {
    default "";
    ${DOMAINE_ADMIN} "noindex, nofollow";
}

server {
    listen 80;
    listen [::]:80;
    server_name ${DOMAINE} ${DOMAINE_ADMIN};

    root ${APP_DIR}/frontend/dist;
    index index.html;
    client_max_body_size 1m;
    server_tokens off;

    # Assistant IA : réponses en streaming (SSE), donc sans mise en tampon.
    location = /api/assistant {
        proxy_pass http://127.0.0.1:${PORT_API};
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Connection "";
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 120s;
        include ${NGINX_SECURITE};
    }

    location /api/ {
        proxy_pass http://127.0.0.1:${PORT_API};
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 90s;
        include ${NGINX_SECURITE};
    }

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        include ${NGINX_SECURITE};
        try_files $uri =404;
    }

    location = /index.html {
        add_header Cache-Control "no-cache";
        add_header X-Robots-Tag $dhiki_robots always;
        include ${NGINX_SECURITE};
    }

    # Sur le sous-domaine admin, la racine mène directement au back-office.
    location = / {
        if ($host = ${DOMAINE_ADMIN}) {
            return 302 /admin;
        }
        try_files /index.html =404;
        add_header Cache-Control "no-cache";
        include ${NGINX_SECURITE};
    }

    location / {
        add_header X-Robots-Tag $dhiki_robots always;
        include ${NGINX_SECURITE};
        try_files $uri $uri/ /index.html;
    }
}
NGINX
sudo ln -sfn "$NGINX_DISPO" "$NGINX_ACTIF"
sudo nginx -t
sudo systemctl reload nginx

etape "Préparation terminée"
cat <<FIN
  1. Renseigner PGPASSWORD dans backend/.env
  2. Premier déploiement :  bash deploy/deployer.sh --seed
  3. DNS : faire pointer ${DOMAINE_ADMIN} vers ce serveur (même IP que ${DOMAINE})
  4. HTTPS :  sudo certbot --nginx -d ${DOMAINE} -d ${DOMAINE_ADMIN}
  5. Compte admin de production :  cd backend && npm run admin:creer -- --help
FIN
