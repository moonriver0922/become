#!/usr/bin/env bash
# Idempotent DigitalOcean deploy & zero-URL-change update script.
# Usage on DigitalOcean Droplet: ./scripts/deploy-do.sh
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ ! -f .env.production ]]; then
  echo "ERROR: .env.production not found. Copy .env.production.example -> .env.production and fill your keys first."
  exit 1
fi

echo "[1/3] Pulling latest verified commits on current branch..."
git pull --ff-only

# Detect whether another container (not become-caddy) already serves port 80
EXTERNAL_PROXY_CONTAINER=$(docker ps --filter "publish=80" --format "{{.Names}}" | grep -v "^become-caddy$" | head -n1 || true)

if [[ -n "$EXTERNAL_PROXY_CONTAINER" ]]; then
  PROXY_NET="${EXTERNAL_PROXY_NETWORK:-$(docker inspect "$EXTERNAL_PROXY_CONTAINER" --format '{{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}' | awk '{print $1}')}"
  echo "[2/3] Detected existing reverse proxy ($EXTERNAL_PROXY_CONTAINER on network $PROXY_NET)."
  echo "      Rebuilding only become-jinshan (SQLite /data volume preserved)..."
  docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build --no-deps become
  if [[ -n "$PROXY_NET" ]]; then
    docker network connect "$PROXY_NET" become-jinshan 2>/dev/null || true
    echo "      Connected become-jinshan to network: $PROXY_NET"
  fi
else
  echo "[2/3] Rebuilding & restarting Become + Caddy (SQLite /data volume preserved)..."
  docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build --remove-orphans
fi

echo "[3/3] Checking container status..."
docker compose -f docker-compose.prod.yml --env-file .env.production ps
echo "Done. Fixed public URL stays unchanged while running commit $(git rev-parse --short HEAD)."
