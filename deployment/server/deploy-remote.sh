#!/usr/bin/env bash
set -euo pipefail

APP_ROOT="/opt/meetings-tsaritservices/current"
NGINX_SITE_NAME="meetings.tsaritservices.com"

cd "$APP_ROOT"

echo "Creating database if needed..."
mysql -uroot -p'Tsarit@12345' <<'SQL'
CREATE DATABASE IF NOT EXISTS meeting_app_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
SQL

echo "Building and starting containers..."
docker compose --env-file deployment/server/.env -f deployment/server/docker-compose.prod.yml down --remove-orphans || true
docker compose --env-file deployment/server/.env -f deployment/server/docker-compose.prod.yml up -d --build

echo "Installing nginx site..."
cp deployment/server/meetings.tsaritservices.com.nginx.conf "/etc/nginx/sites-available/${NGINX_SITE_NAME}"
ln -sfn "/etc/nginx/sites-available/${NGINX_SITE_NAME}" "/etc/nginx/sites-enabled/${NGINX_SITE_NAME}"
nginx -t
systemctl reload nginx

echo "Smoke test through nginx..."
curl -I -H 'Host: meetings.tsaritservices.com' http://127.0.0.1/
curl -I -H 'Host: meetings.tsaritservices.com' http://127.0.0.1/api/meetings/status/active || true

echo "Deployment completed."
