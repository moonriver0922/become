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

# Upgrade legacy MiniMax M4 default in .env.production to low-latency minimax/minimax-m3.1-flash (D-052).
# Set OPENROUTER_KEEP_MODEL=1 before running deploy-do.sh to retain an explicit minimax/minimax-m4 config.
if [[ "${OPENROUTER_KEEP_MODEL:-0}" != "1" ]] && grep -qE '^OPENROUTER_MODEL=minimax/minimax-m4[[:space:]]*$' .env.production; then
  echo "[migrate] Upgrading OPENROUTER_MODEL minimax/minimax-m4 -> minimax/minimax-m3.1-flash (D-052)..."
  UMASK_OLD=$(umask)
  umask 077
  BACKUP_FILE=".env.production.bak.$(date +%Y%m%d%H%M%S)"
  cp -p .env.production "${BACKUP_FILE}"
  chmod 600 "${BACKUP_FILE}"
  TMP_ENV=$(mktemp .env.production.tmp.XXXXXX)
  if awk '
    /^OPENROUTER_MODEL=minimax\/minimax-m4[ \t\r]*$/ {
      print "OPENROUTER_MODEL=minimax/minimax-m3.1-flash"
      next
    }
    { print }
  ' .env.production > "${TMP_ENV}"; then
    chmod 600 "${TMP_ENV}"
    mv "${TMP_ENV}" .env.production
    umask "${UMASK_OLD}"
    echo "[migrate] Updated .env.production (backup: ${BACKUP_FILE}; pass OPENROUTER_KEEP_MODEL=1 to keep minimax-m4)."
  else
    rm -f "${TMP_ENV}"
    umask "${UMASK_OLD}"
    echo "ERROR: Failed to migrate .env.production cleanly." >&2
    exit 1
  fi
fi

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
