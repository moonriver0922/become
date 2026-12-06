import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  authorizeRequest,
  buildLogoutCookie,
  PreviewAuthError,
  resetUnlockThrottleForTests,
  unlockWithInviteCode,
  verifyGuestCookie,
} from "../src/server/preview-auth";
import { LearningStore } from "../src/server/learning-store";
import { Store } from "../src/server/store";
import { learningAction, learningState } from "../src/server/learning-app";
import { transcribeRequest, VoiceInputError } from "../src/server/transcription";
import Settings from "../app/components/Settings";

function tunnelRequest(
  path: string,
  opts: {
    method?: string;
    host?: string;
    proto?: string;
    origin?: string;
    cookie?: string;
    ip?: string;
    contentType?: string;
    body?: BodyInit;
  } = {},
) {
  const host = opts.host ?? "warm-cedar-42.trycloudflare.com";
  const proto = opts.proto ?? "https";
  const headers = new Headers();
  headers.set("host", host);
  headers.set("x-forwarded-host", host);
  headers.set("x-forwarded-proto", proto);
  if (opts.origin !== undefined) {
    if (opts.origin) headers.set("origin", opts.origin);
  } else if ((opts.method || "GET") !== "GET") {
    headers.set("origin", `${proto}://${host}`);
  }
  if (opts.cookie) headers.set("cookie", opts.cookie);
  if (opts.ip) headers.set("cf-connecting-ip", opts.ip);
  if (opts.contentType) headers.set("content-type", opts.contentType);
  return new Request(`http://127.0.0.1:3010${path}`, {
    method: opts.method || "GET",
    headers,
    ...(opts.body ? { body: opts.body } : {}),
  });
}

test("FP-01: Default loopback mode stays unchanged when preview env vars are absent", () => {
  const env = { OPENAI_API_KEY: "test-key" };
  const okReq = new Request("http://127.0.0.1:3000/api/state", {
    headers: { host: "127.0.0.1:3000" },
  });
  const auth = authorizeRequest(okReq, env);
  assert.equal(auth.owner, "local");
  assert.equal(auth.previewMode, false);
  assert.equal(auth.settingsLocked, false);

  const remoteReq = tunnelRequest("/api/state");
  assert.throws(
    () => authorizeRequest(remoteReq, env),
    (err: unknown) => err instanceof PreviewAuthError && err.status === 403,
  );

  const csrfReq = new Request("http://127.0.0.1:3000/api/action", {
    method: "POST",
    headers: { host: "127.0.0.1:3000", origin: "https://evil.example" },
  });
  assert.throws(
    () => authorizeRequest(csrfReq, env),
    (err: unknown) => err instanceof PreviewAuthError && err.status === 403,
  );
});

test("FP-02: Preview mode enforces host allowlist, CSRF check, signed cookies, code rotation, and brute-force throttle", () => {
  resetUnlockThrottleForTests();
  const env = {
    OPENAI_API_KEY: "test-key",
    BECOME_INVITE_CODE: "friend-secret-2026",
    BECOME_ALLOW_TUNNEL: "1",
  };

  // Disallowed host -> 403
  assert.throws(
    () => authorizeRequest(tunnelRequest("/api/state", { host: "evil.example.com" }), env),
    (err: unknown) => err instanceof PreviewAuthError && err.status === 403,
  );

  // Cross-origin CSRF on allowed tunnel host -> 403
  assert.throws(
    () =>
      authorizeRequest(
        tunnelRequest("/api/action", {
          method: "POST",
          origin: "https://attacker.example",
        }),
        env,
      ),
    (err: unknown) => err instanceof PreviewAuthError && err.status === 403,
  );

  // Unauthenticated tunnel request -> 401 requiresUnlock
  assert.throws(
    () => authorizeRequest(tunnelRequest("/api/state"), env),
    (err: unknown) =>
      err instanceof PreviewAuthError &&
      err.status === 401 &&
      err.requiresUnlock === true,
  );

  // Forged / tampered cookie -> 401 requiresUnlock
  assert.throws(
    () =>
      authorizeRequest(
        tunnelRequest("/api/state", {
          cookie: "become_preview=guest-abcdef123456." + "0".repeat(64),
        }),
        env,
      ),
    (err: unknown) =>
      err instanceof PreviewAuthError &&
      err.status === 401 &&
      err.requiresUnlock === true,
  );

  // Unlock with valid invite code sets HttpOnly + Secure cookie
  const unlocked = unlockWithInviteCode(
    tunnelRequest("/api/unlock", { method: "POST", ip: "203.0.113.10" }),
    "friend-secret-2026",
    env,
  );
  assert.match(unlocked.owner, /^guest-[a-f0-9]{16}$/);
  assert.ok(unlocked.cookieHeader.includes("HttpOnly"));
  assert.ok(unlocked.cookieHeader.includes("SameSite=Lax"));
  assert.ok(unlocked.cookieHeader.includes("Secure"));

  const cookiePair = unlocked.cookieHeader.split(";")[0];
  const auth = authorizeRequest(
    tunnelRequest("/api/state", { cookie: cookiePair }),
    env,
  );
  assert.equal(auth.owner, unlocked.owner);
  assert.equal(auth.previewMode, true);
  assert.equal(auth.settingsLocked, true);

  // Fallback SSH HTTPS tunnel domains are also allowed under BECOME_ALLOW_TUNNEL=1
  for (const host of [
    "abc123def456.lhr.life",
    "rnx-143-244-44-142.a.free.pinggy.link",
    "ab12c-143-244-44-142.run.pinggy-free.link",
    "demo123.free.pinggy.io",
    "demo123.serveo.net",
    "demo123.serveousercontent.com",
  ]) {
    const fallbackAuth = authorizeRequest(
      tunnelRequest("/api/state", { host, cookie: cookiePair }),
      env,
    );
    assert.equal(fallbackAuth.owner, unlocked.owner);
  }

  // Rotating invite code immediately invalidates previous cookies
  assert.equal(verifyGuestCookie(cookiePair, "rotated-new-code"), null);

  // Brute-force throttling after 10 bad attempts -> 429
  for (let i = 0; i < 10; i++) {
    assert.throws(
      () =>
        unlockWithInviteCode(
          tunnelRequest("/api/unlock", { method: "POST", ip: "203.0.113.99" }),
          "wrong-code",
          env,
          1000 + i,
        ),
      (err: unknown) => err instanceof PreviewAuthError && err.status === 401,
    );
  }
  assert.throws(
    () =>
      unlockWithInviteCode(
        tunnelRequest("/api/unlock", { method: "POST", ip: "203.0.113.99" }),
        "friend-secret-2026",
        env,
        2000,
      ),
    (err: unknown) => err instanceof PreviewAuthError && err.status === 429,
  );

  const logout = buildLogoutCookie(true);
  assert.ok(logout.includes("Max-Age=0"));
  assert.ok(logout.includes("Secure"));
  resetUnlockThrottleForTests();
});

test("FP-03: Guest A and Guest B have isolated sessions/artifacts, locked settings, and shared daily quota", async () => {
  resetUnlockThrottleForTests();
  const db = new LearningStore(":memory:");
  const usage = new Store(":memory:");
  const env = {
    OPENAI_API_KEY: "test-key",
    BECOME_INVITE_CODE: "alpha-friend",
    BECOME_ALLOW_TUNNEL: "1",
    MODEL_DAILY_CALL_LIMIT: "120",
  };
  try {
    const gA = unlockWithInviteCode(
      tunnelRequest("/api/unlock", { method: "POST", ip: "198.51.100.1" }),
      "alpha-friend",
      env,
    );
    const gB = unlockWithInviteCode(
      tunnelRequest("/api/unlock", { method: "POST", ip: "198.51.100.2" }),
      "alpha-friend",
      env,
    );
    assert.notEqual(gA.owner, gB.owner);

    // Guest A creates a FIN-PROFIT session
    const createdA = await learningAction(
      {
        action: "create",
        id: null,
        operationId: "ga-create",
        input: { nodeId: "FIN-PROFIT", instantStart: true },
      },
      db,
      usage,
      env,
      undefined,
      undefined,
      usage,
      gA.owner,
    );
    assert.equal(createdA.state.sessions.length, 1);
    assert.equal(createdA.state.config.settingsLocked, true);
    assert.equal(createdA.state.config.previewMode, true);

    // Guest B sees ZERO of Guest A's sessions and cannot access Guest A's session ID
    const stateB = learningState(db, usage, env, usage, gB.owner);
    assert.equal(stateB.sessions.length, 0);
    await assert.rejects(
      () =>
        learningAction(
          {
            action: "diagnose",
            id: createdA.result!.id,
            operationId: "gb-snoop",
            input: { text: "偷看别人会话", instantGuide: true },
          },
          db,
          usage,
          env,
          undefined,
          undefined,
          usage,
          gB.owner,
        ),
      /不存在/,
    );

    // Settings & models actions are strictly blocked in preview mode
    await assert.rejects(
      () =>
        learningAction(
          {
            action: "settings",
            id: null,
            operationId: "ga-set",
            input: { model: "gpt-6.2-sol", effort: "low", key: "sk-hijack" },
          },
          db,
          usage,
          env,
          undefined,
          undefined,
          usage,
          gA.owner,
        ),
      /已锁定服务设置/,
    );
    await assert.rejects(
      () =>
        learningAction(
          {
            action: "models",
            id: null,
            operationId: "ga-models",
            input: {},
          },
          db,
          usage,
          env,
          undefined,
          undefined,
          usage,
          gA.owner,
        ),
      /已锁定服务设置/,
    );

    // Locked Settings UI omits API key input and shows read-only status + logout button
    const lockedHtml = renderToStaticMarkup(
      createElement(Settings, {
        state: createdA.state,
        run: async () => {},
        busy: false,
        models: [],
        onLogoutPreview: async () => {},
      }),
    );
    assert.ok(lockedHtml.includes("远程试玩模式"));
    assert.ok(lockedHtml.includes("退出试玩口令"));
    assert.equal(lockedHtml.includes("OpenAI API Key"), false);
  } finally {
    db.close();
    usage.close();
  }
});

test("FP-04: Voice transcription honors preview auth over Cloudflare HTTPS tunnel and shares global quota", async () => {
  resetUnlockThrottleForTests();
  const usage = new Store(":memory:");
  const env = {
    OPENAI_API_KEY: "test-key",
    BECOME_INVITE_CODE: "voice-ok",
    BECOME_ALLOW_TUNNEL: "1",
    MODEL_DAILY_CALL_LIMIT: "120",
  };
  const validWebm = new Uint8Array(256);
  validWebm.set([0x1a, 0x45, 0xdf, 0xa3], 0);
  try {
    // Unauthenticated voice request -> 401
    await assert.rejects(
      () =>
        transcribeRequest(
          tunnelRequest("/api/transcribe", {
            method: "POST",
            contentType: "audio/webm",
            body: validWebm,
          }),
          usage,
          env,
          async () => "不会执行",
        ),
      (err: unknown) => err instanceof VoiceInputError && err.status === 401,
    );

    // Authenticated same-origin tunnel request -> succeeds and increments shared quota
    const guest = unlockWithInviteCode(
      tunnelRequest("/api/unlock", { method: "POST", ip: "198.51.100.7" }),
      "voice-ok",
      env,
    );
    const cookiePair = guest.cookieHeader.split(";")[0];
    const out = await transcribeRequest(
      tunnelRequest("/api/transcribe", {
        method: "POST",
        contentType: "audio/webm",
        cookie: cookiePair,
        body: validWebm,
      }),
      usage,
      env,
      async () => "客户账期九十天，周五发薪前必须查现金余额。",
    );
    assert.equal(out.text, "客户账期九十天，周五发薪前必须查现金余额。");
    assert.equal(usage.usageCount("local"), 1);
  } finally {
    usage.close();
  }
});

test("FP-05: Public demo behind Docker 0.0.0.0:3000 + Caddy X-Forwarded-Host auto-mints isolated guest cookie while rejecting bare 0.0.0.0 host", () => {
  const env = {
    BECOME_PUBLIC_DEMO: "1",
    BECOME_ALLOWED_HOSTS: "168-144-33-6.sslip.io",
    BECOME_SESSION_SECRET: "test-session-secret",
  };
  const proxiedReq = new Request("http://0.0.0.0:3000/api/lever/state", {
    headers: {
      host: "168-144-33-6.sslip.io",
      "x-forwarded-host": "168-144-33-6.sslip.io",
      "x-forwarded-proto": "https",
    },
  });
  const ctx = authorizeRequest(proxiedReq, env);
  assert.match(ctx.owner, /^guest-[a-f0-9]{16}$/);
  assert.equal(ctx.settingsLocked, true);
  assert.equal(ctx.secure, true);
  assert.ok(ctx.setCookieHeader?.includes("HttpOnly"));
  assert.ok(ctx.setCookieHeader?.includes("Secure"));

  const bareZeroReq = new Request("http://0.0.0.0:3000/api/lever/state", {
    headers: { host: "0.0.0.0:3000" },
  });
  assert.throws(
    () => authorizeRequest(bareZeroReq, env),
    (err: unknown) => err instanceof PreviewAuthError && err.status === 403,
  );
});
