import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { Env } from "./model-config";

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);
const INTERNAL_BIND_HOSTS = new Set([
  "127.0.0.1",
  "localhost",
  "[::1]",
  "0.0.0.0",
  "[::]",
]);
const COOKIE_NAME = "become_preview";
const GUEST_ID_RE = /^guest-[a-f0-9]{12,32}$/;
const TUNNEL_HOST_PATTERNS = [
  /^[a-z0-9-]+\.trycloudflare\.com$/i,
  /^[a-z0-9.-]+\.pinggy(-free)?\.(link|io|online|app|cloud)$/i,
  /^[a-z0-9-]+\.lhr\.(life|rocks)$/i,
  /^[a-z0-9.-]+\.serveo\.net$/i,
  /^[a-z0-9.-]+\.serveousercontent\.com$/i,
];
const MAX_FAILED_ATTEMPTS = 10;
const THROTTLE_WINDOW_MS = 10 * 60 * 1000;

export class PreviewAuthError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly requiresUnlock = false,
  ) {
    super(message);
  }
}

export type AuthorizedContext = {
  owner: string;
  previewMode: boolean;
  settingsLocked: boolean;
  secure: boolean;
  /** Set when Public Demo mode automatically mints an isolated signed guest cookie */
  setCookieHeader?: string;
};

const failedAttempts = new Map<string, number[]>();

export function resetUnlockThrottleForTests() {
  failedAttempts.clear();
}

export function isPreviewMode(env: Env = process.env): boolean {
  return Boolean(env.BECOME_INVITE_CODE?.trim());
}

export function isPublicDemoMode(env: Env = process.env): boolean {
  return (
    env.BECOME_PUBLIC_DEMO === "1" || env.BECOME_PUBLIC_DEMO === "true"
  );
}

export function isSettingsLocked(env: Env = process.env): boolean {
  return (
    env.BECOME_LOCK_SETTINGS === "1" ||
    env.BECOME_LOCK_SETTINGS === "true" ||
    isPreviewMode(env) ||
    isPublicDemoMode(env)
  );
}

function sha256Buf(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

function safeEqualText(a: string, b: string): boolean {
  return timingSafeEqual(sha256Buf(a), sha256Buf(b));
}

function signGuestId(guestId: string, inviteCode: string): string {
  return createHmac("sha256", `${inviteCode}::become-preview-cookie-v1`)
    .update(guestId, "utf8")
    .digest("hex");
}

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = v;
  }
  return out;
}

function effectiveRequestOrigin(request: Request): {
  url: URL;
  effective: URL;
  secure: boolean;
} {
  const url = new URL(request.url);
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const rawHost = forwardedHost || request.headers.get("host")?.trim() || url.host;
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    ?.toLowerCase();
  const proto =
    forwardedProto === "https" || forwardedProto === "http"
      ? forwardedProto
      : url.protocol.replace(":", "");
  let effective: URL;
  try {
    effective = new URL(`${proto}://${rawHost}`);
  } catch {
    throw new PreviewAuthError("无效的访问地址。", 403);
  }
  return { url, effective, secure: effective.protocol === "https:" };
}

function matchesAllowedHost(hostname: string, env: Env): boolean {
  const low = hostname.toLowerCase();
  if (LOOPBACK_HOSTS.has(low)) return true;
  if (
    env.BECOME_ALLOW_TUNNEL === "1" &&
    TUNNEL_HOST_PATTERNS.some((re) => re.test(low))
  ) {
    return true;
  }
  const extra = (env.BECOME_ALLOWED_HOSTS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  for (const rule of extra) {
    if (rule.startsWith("*.")) {
      const suffix = rule.slice(1); // ".example.com"
      if (low.endsWith(suffix) && low.length > suffix.length) return true;
    } else if (low === rule) {
      return true;
    }
  }
  return false;
}

export function verifyHostAndOrigin(
  request: Request,
  env: Env = process.env,
): { effective: URL; secure: boolean; previewMode: boolean; publicDemo: boolean } {
  const preview = isPreviewMode(env);
  const publicDemo = isPublicDemoMode(env);
  const remoteAllowed = preview || publicDemo;
  const { url, effective, secure } = effectiveRequestOrigin(request);

  if (!remoteAllowed) {
    if (
      !LOOPBACK_HOSTS.has(effective.hostname.toLowerCase()) ||
      !LOOPBACK_HOSTS.has(url.hostname.toLowerCase())
    ) {
      throw new PreviewAuthError("此试用版本仅允许本机访问。", 403);
    }
  } else {
    if (!matchesAllowedHost(effective.hostname, env)) {
      throw new PreviewAuthError(
        `当前域名（${effective.hostname}）未在试玩白名单中。`,
        403,
      );
    }
    if (
      !INTERNAL_BIND_HOSTS.has(url.hostname.toLowerCase()) &&
      !matchesAllowedHost(url.hostname, env)
    ) {
      throw new PreviewAuthError("当前服务地址未获授权。", 403);
    }
  }

  const origin = request.headers.get("origin");
  if (origin && origin !== effective.origin) {
    throw new PreviewAuthError("拒绝跨来源访问。", 403);
  }
  return { effective, secure, previewMode: preview, publicDemo };
}

export function verifyGuestCookie(
  cookieHeader: string | null,
  signingSecret: string,
): string | null {
  const raw = parseCookies(cookieHeader)[COOKIE_NAME];
  if (!raw) return null;
  const dot = raw.indexOf(".");
  if (dot <= 0) return null;
  const guestId = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  if (!GUEST_ID_RE.test(guestId) || !/^[a-f0-9]{64}$/.test(sig)) return null;
  const expected = signGuestId(guestId, signingSecret);
  return safeEqualText(sig, expected) ? guestId : null;
}

function buildGuestCookieHeader(
  owner: string,
  signingSecret: string,
  secure: boolean,
  maxAgeSec = 2592000,
): string {
  const sig = signGuestId(owner, signingSecret);
  return [
    `${COOKIE_NAME}=${owner}.${sig}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    `Max-Age=${maxAgeSec}`,
    ...(secure ? ["Secure"] : []),
  ].join("; ");
}

export function authorizeRequest(
  request: Request,
  env: Env = process.env,
): AuthorizedContext {
  const { secure, previewMode, publicDemo } = verifyHostAndOrigin(request, env);
  const settingsLocked = isSettingsLocked(env);

  // D-050: Zero-password Public Demo mode with automatic per-browser isolated signed guest cookie
  if (publicDemo && !previewMode) {
    const signingSecret =
      env.BECOME_SESSION_SECRET?.trim() || "become-public-demo-session-v1";
    const existingGuest = verifyGuestCookie(
      request.headers.get("cookie"),
      signingSecret,
    );
    if (existingGuest) {
      return {
        owner: existingGuest,
        previewMode: false,
        settingsLocked: true,
        secure,
      };
    }
    const freshOwner = `guest-${randomBytes(8).toString("hex")}`;
    return {
      owner: freshOwner,
      previewMode: false,
      settingsLocked: true,
      secure,
      setCookieHeader: buildGuestCookieHeader(freshOwner, signingSecret, secure),
    };
  }

  if (!previewMode) {
    return {
      owner: "local",
      previewMode: false,
      settingsLocked,
      secure,
    };
  }
  const inviteCode = env.BECOME_INVITE_CODE!.trim();
  const guestOwner = verifyGuestCookie(request.headers.get("cookie"), inviteCode);
  if (!guestOwner) {
    throw new PreviewAuthError("请输入试玩口令后开始体验。", 401, true);
  }
  return {
    owner: guestOwner,
    previewMode: true,
    settingsLocked: true,
    secure,
  };
}

function clientKey(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip")?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "default"
  );
}

export function unlockWithInviteCode(
  request: Request,
  submittedCode: string,
  env: Env = process.env,
  now = Date.now(),
): { owner: string; cookieHeader: string } {
  const { secure, previewMode } = verifyHostAndOrigin(request, env);
  if (!previewMode) {
    throw new PreviewAuthError("当前未开启远程试玩口令模式。", 400);
  }
  const key = clientKey(request);
  const recent = (failedAttempts.get(key) || []).filter(
    (t) => now - t < THROTTLE_WINDOW_MS,
  );
  if (recent.length >= MAX_FAILED_ATTEMPTS) {
    failedAttempts.set(key, recent);
    throw new PreviewAuthError("尝试次数过多，请 10 分钟后再试。", 429, true);
  }

  const expected = env.BECOME_INVITE_CODE!.trim();
  const clean = submittedCode.trim();
  if (!clean || !safeEqualText(clean, expected)) {
    recent.push(now);
    failedAttempts.set(key, recent);
    throw new PreviewAuthError("口令不对，请向分享链接的朋友确认。", 401, true);
  }

  // Successful unlock clears failure counter for this client and preserves existing valid guest cookie if present
  failedAttempts.delete(key);
  const existing = verifyGuestCookie(request.headers.get("cookie"), expected);
  const owner = existing || `guest-${randomBytes(8).toString("hex")}`;
  const sig = signGuestId(owner, expected);
  const parts = [
    `${COOKIE_NAME}=${owner}.${sig}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    "Max-Age=604800",
    ...(secure ? ["Secure"] : []),
  ];
  return { owner, cookieHeader: parts.join("; ") };
}

export function buildLogoutCookie(secure: boolean): string {
  return [
    `${COOKIE_NAME}=`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    "Max-Age=0",
    ...(secure ? ["Secure"] : []),
  ].join("; ");
}
