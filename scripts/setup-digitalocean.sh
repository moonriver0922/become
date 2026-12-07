#!/usr/bin/env bash
# 「进山 · Become」One-Click DigitalOcean Bootstrap & HTTPS Deploy Script (Ubuntu/Debian)
# Run on your DigitalOcean Droplet inside the cloned repo:
#   bash scripts/setup-digitalocean.sh
# Subsequent updates after submission (keeps fixed URL & SQLite data):
#   ./scripts/deploy-do.sh
set -euo pipefail

cd "$(dirname "$0")/.."

echo "============================================================"
echo "  进山 · Become — DigitalOcean 一键上线脚本 (MiniMax M3.1 Flash)"
echo "============================================================"

# 1. Install Docker & Compose plugin if missing
if ! command -v docker >/dev/null 2>&1; then
  echo "[1/5] 未检测到 Docker，正在自动安装 Docker..."
  curl -fsSL https://get.docker.com | sh
  systemctl enable --now docker || true
else
  echo "[1/5] 已检测到 Docker ($(docker --version | head -n1))"
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "[1/5] 正在安装 docker-compose-plugin..."
  apt-get update -y && apt-get install -y docker-compose-plugin
fi

# 2. Allow 80/443 in UFW if UFW is active (preserve SSH 22)
if command -v ufw >/dev/null 2>&1 && ufw status | grep -qi "Status: active"; then
  echo "[2/5] 检测到 UFW 防火墙已启用，放行 80 / 443 端口..."
  ufw allow 80/tcp >/dev/null || true
  ufw allow 443/tcp >/dev/null || true
else
  echo "[2/5] 防火墙检查完成。"
fi

# 3. Configure .env.production interactively if not already present
if [[ -f .env.production ]]; then
  echo "[3/5] 检测到已有 .env.production，直接沿用现有配置（如需重置请先删除该文件）。"
  PUBLIC_DOMAIN=$(grep -E '^PUBLIC_DOMAIN=' .env.production | head -n1 | cut -d= -f2- || true)
else
  echo "[3/5] 正在自动检测本机公网 IP..."
  PUBLIC_IP=$(curl -fsSL --max-time 6 https://api.ipify.org 2>/dev/null || curl -fsSL --max-time 6 https://ifconfig.me 2>/dev/null || echo "")
  DEFAULT_DOMAIN=""
  if [[ -n "$PUBLIC_IP" ]]; then
    DEFAULT_DOMAIN="${PUBLIC_IP//./-}.sslip.io"
    echo "    检测到公网 IP: $PUBLIC_IP"
    echo "    默认免费固定 HTTPS 域名: $DEFAULT_DOMAIN"
  fi

  read -rp "请输入固定访问域名（直接回车使用默认 ${DEFAULT_DOMAIN:-需手动输入}）: " INPUT_DOMAIN
  PUBLIC_DOMAIN="${INPUT_DOMAIN:-$DEFAULT_DOMAIN}"
  PUBLIC_DOMAIN="${PUBLIC_DOMAIN#https://}"
  PUBLIC_DOMAIN="${PUBLIC_DOMAIN#http://}"
  PUBLIC_DOMAIN="${PUBLIC_DOMAIN%%/*}"
  if [[ -z "$PUBLIC_DOMAIN" ]]; then
    echo "错误：域名不能为空。"
    exit 1
  fi

  read -rsp "请粘贴 OPENROUTER_API_KEY (输入时不回显，回车确认): " OPENROUTER_API_KEY
  echo ""
  if [[ -z "$OPENROUTER_API_KEY" ]]; then
    echo "错误：OPENROUTER_API_KEY 不能为空。"
    exit 1
  fi

  read -rp "请输入 OpenRouter 模型 ID（直接回车默认 minimax/minimax-m3.1-flash）: " INPUT_MODEL
  OPENROUTER_MODEL="${INPUT_MODEL:-minimax/minimax-m3.1-flash}"

  read -rsp "请粘贴 ZHIHU_ACCESS_SECRET (输入时不回显，回车确认): " ZHIHU_ACCESS_SECRET
  echo ""
  if [[ -z "$ZHIHU_ACCESS_SECRET" ]]; then
    echo "错误：ZHIHU_ACCESS_SECRET 不能为空。"
    exit 1
  fi

  SESSION_SECRET=$(openssl rand -hex 32 2>/dev/null || head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')

  cat > .env.production <<EOF
PUBLIC_DOMAIN=${PUBLIC_DOMAIN}
BECOME_ALLOWED_HOSTS=${PUBLIC_DOMAIN}
BECOME_PUBLIC_DEMO=1
BECOME_LOCK_SETTINGS=1
BECOME_SESSION_SECRET=${SESSION_SECRET}
OPENROUTER_API_KEY=${OPENROUTER_API_KEY}
OPENROUTER_MODEL=${OPENROUTER_MODEL}
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
OPENROUTER_SITE_URL=https://${PUBLIC_DOMAIN}
ZHIHU_TRANSPORT=http
ZHIHU_ACCESS_SECRET=${ZHIHU_ACCESS_SECRET}
MODEL_DAILY_CALL_LIMIT=500
MODEL_TIMEOUT_MS=90000
EOF
  chmod 600 .env.production
  echo "    已安全写入 .env.production (权限 600，绝不入库)。"
fi

# 4. Build & start Become + Caddy HTTPS
echo "[4/5] 正在构建并启动 进山 · Become 与 Caddy 自动 HTTPS（首次约 1–2 分钟）..."
docker compose -f docker-compose.prod.yml up -d --build --remove-orphans

# 5. Wait & verify local health
echo "[5/5] 等待服务就绪..."
sleep 6
docker compose -f docker-compose.prod.yml ps

echo ""
echo "============================================================"
echo "  上线完成！"
echo "  你的固定公网地址: https://${PUBLIC_DOMAIN}"
echo "  访客免口令直进，每台浏览器自动隔离独立足迹，设置已锁死。"
echo ""
echo "  以后提交参赛后随时更新版本，只需执行："
echo "    ./scripts/deploy-do.sh"
echo "============================================================"
