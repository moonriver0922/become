#!/usr/bin/env bash
set -euo pipefail

export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v node >/dev/null 2>&1; then
  echo "错误：未找到 node，请先安装 Node.js >= 22.5。" >&2
  exit 1
fi

if ! command -v cloudflared >/dev/null 2>&1; then
  echo "未检测到 cloudflared（Cloudflare 临时 HTTPS 隧道工具）。" >&2
  echo "请先执行一次安装：brew install cloudflared" >&2
  echo "安装完成后再运行：bash scripts/start-friend-preview.sh" >&2
  exit 1
fi

PORT="${BECOME_PREVIEW_PORT:-3010}"
PREVIEW_DB="${BECOME_PREVIEW_DB_PATH:-.data/friend-preview/become.sqlite}"
DAILY_LIMIT="${MODEL_DAILY_CALL_LIMIT:-120}"
INVITE_CODE="${BECOME_INVITE_CODE:-$(node -e 'console.log(require("node:crypto").randomBytes(4).toString("hex"))')}"

mkdir -p "$(dirname "$PREVIEW_DB")"

if [[ "${1:-}" == "--build" ]] || [[ ! -f ".next/BUILD_ID" ]]; then
  echo "正在构建生产版本…"
  npm run build
fi

SERVER_PID=""
cleanup() {
  if [[ -n "$SERVER_PID" ]] && kill -0 "$SERVER_PID" 2>/dev/null; then
    echo ""
    echo "正在停止本地试玩服务 (PID $SERVER_PID)…"
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

BECOME_DB_PATH="$PREVIEW_DB" \
BECOME_USAGE_DB_PATH="$PREVIEW_DB" \
BECOME_INVITE_CODE="$INVITE_CODE" \
BECOME_ALLOW_TUNNEL="1" \
BECOME_LOCK_SETTINGS="1" \
MODEL_DAILY_CALL_LIMIT="$DAILY_LIMIT" \
./node_modules/.bin/next start -H 127.0.0.1 -p "$PORT" >/tmp/become-friend-preview-next.log 2>&1 &
SERVER_PID=$!

for _ in $(seq 1 40); do
  if curl -s -o /dev/null "http://127.0.0.1:$PORT"; then
    break
  fi
  sleep 0.25
done

if ! kill -0 "$SERVER_PID" 2>/dev/null; then
  echo "启动本地服务失败，最近日志如下：" >&2
  tail -n 30 /tmp/become-friend-preview-next.log >&2 || true
  exit 1
fi

echo "================================================================"
echo "Become 朋友远程试玩模式已就绪（本机 .data/become.sqlite 完全隔离）"
echo "  本机端口：http://127.0.0.1:$PORT"
echo "  隔离数据：$PREVIEW_DB"
echo "  共享限额：每日上限 $DAILY_LIMIT 次模型调用（已锁定设置页）"
echo "  体验口令：$INVITE_CODE"
echo "----------------------------------------------------------------"
echo "正在建立 Cloudflare 临时 HTTPS 隧道（下方出现 https://*.trycloudflare.com 后"
echo "把链接和体验口令发给朋友即可；按 Ctrl+C 立即同时关闭隧道与服务）…"
echo "================================================================"

cloudflared tunnel --url "http://127.0.0.1:$PORT"
