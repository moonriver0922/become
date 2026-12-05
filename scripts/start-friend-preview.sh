#!/usr/bin/env bash
set -euo pipefail

export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v node >/dev/null 2>&1; then
  echo "错误：未找到 node，请先安装 Node.js >= 22.5。" >&2
  exit 1
fi

PORT="${BECOME_PREVIEW_PORT:-3010}"
PREVIEW_DB="${BECOME_PREVIEW_DB_PATH:-.data/friend-preview/become.sqlite}"
DAILY_LIMIT="${MODEL_DAILY_CALL_LIMIT:-120}"
TUNNEL_PROVIDER="${BECOME_TUNNEL_PROVIDER:-auto}"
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
echo "  本机端口：http://127.0.0.1:${PORT}"
echo "  隔离数据：${PREVIEW_DB}"
echo "  共享限额：每日上限 ${DAILY_LIMIT} 次模型调用（已锁定设置页）"
echo "  体验口令：${INVITE_CODE}"
echo "  隧道方式：${TUNNEL_PROVIDER}（支持 auto / pinggy / serveo / cloudflare / lhr / none）"
echo "----------------------------------------------------------------"
echo "把下方生成的 https:// 公网链接和体验口令发给朋友即可；"
echo "按 Ctrl+C 立即同时关闭隧道与试玩服务。"
echo "================================================================"

run_pinggy_tunnel() {
  echo "正在通过内置 SSH（443 端口）建立 Pinggy 临时 HTTPS 隧道（若提示输入密码，直接按回车即可）…"
  ssh -p 443 -T -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30 -R0:127.0.0.1:${PORT} free.pinggy.io
}

run_serveo_tunnel() {
  echo "正在通过内置 SSH 建立 Serveo 临时 HTTPS 隧道…"
  ssh -T -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30 -R "80:127.0.0.1:${PORT}" serveo.net
}

run_lhr_tunnel() {
  echo "正在通过内置 SSH 建立 localhost.run 临时 HTTPS 隧道（*.lhr.life）…"
  ssh -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30 -R "80:127.0.0.1:${PORT}" nokey@localhost.run
}

if [[ "${TUNNEL_PROVIDER}" == "none" ]]; then
  echo "已跳过内置隧道；本地试玩服务持续运行在 http://127.0.0.1:${PORT}（按 Ctrl+C 退出）。"
  wait "${SERVER_PID}"
elif [[ "${TUNNEL_PROVIDER}" == "pinggy" ]] || [[ "${TUNNEL_PROVIDER}" == "ssh" ]]; then
  run_pinggy_tunnel
elif [[ "${TUNNEL_PROVIDER}" == "serveo" ]]; then
  run_serveo_tunnel
elif [[ "${TUNNEL_PROVIDER}" == "lhr" ]]; then
  run_lhr_tunnel
elif [[ "${TUNNEL_PROVIDER}" == "cloudflare" ]]; then
  if ! command -v cloudflared >/dev/null 2>&1; then
    echo "未检测到 cloudflared，请先执行 brew install cloudflared 或改用 BECOME_TUNNEL_PROVIDER=pinggy。" >&2
    exit 1
  fi
  cloudflared tunnel --protocol http2 --url "http://127.0.0.1:${PORT}"
else
  if command -v cloudflared >/dev/null 2>&1; then
    echo "尝试 Cloudflare 临时隧道（若遇代理出口 429 限流，将自动切换至 Pinggy SSH 隧道）…"
    set +e
    cloudflared tunnel --protocol http2 --url "http://127.0.0.1:${PORT}"
    CF_STATUS=$?
    set -e
    if [[ "${CF_STATUS}" -eq 0 ]] || [[ "${CF_STATUS}" -eq 130 ]] || [[ "${CF_STATUS}" -eq 143 ]]; then
      exit 0
    fi
    echo ""
    echo "Cloudflare 临时隧道暂不可用（退出码 ${CF_STATUS}），正在自动切换到 Pinggy SSH HTTPS 隧道…"
  fi
  set +e
  run_pinggy_tunnel
  PG_STATUS=$?
  set -e
  if [[ "${PG_STATUS}" -ne 0 ]] && [[ "${PG_STATUS}" -ne 130 ]] && [[ "${PG_STATUS}" -ne 143 ]]; then
    echo ""
    echo "Pinggy 隧道退出（退出码 ${PG_STATUS}），正在尝试 Serveo SSH HTTPS 隧道…"
    run_serveo_tunnel
  fi
fi
