#!/usr/bin/env bash
# Idempotent DigitalOcean deploy & post-submission zero-URL-change update script.
# Usage on DigitalOcean Droplet: ./scripts/deploy-do.sh
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ ! -f .env.production ]]; then
  echo "ERROR: .env.production not found. Copy .env.production.example -> .env.production and fill your keys first."
  exit 1
fi

echo "[1/3] Pulling latest verified commits on current branch..."
git pull --ff-only

echo "[2/3] Rebuilding & restarting Become + Caddy (SQLite /data volume preserved)..."
docker compose -f docker-compose.prod.yml up -d --build --remove-orphans

echo "[3/3] Checking container status..."
docker compose -f docker-compose.prod.yml ps
echo "Done. Fixed public URL stays unchanged while running the latest commit ($(git rev-parse --short HEAD))."
