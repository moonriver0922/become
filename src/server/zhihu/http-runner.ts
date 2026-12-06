import { existsSync } from "node:fs";
import type { ZhihuEnv, ZhihuRunner } from "./questions";

const ZHIHU_API_BASE = "https://developer.zhihu.com";

function readFlag(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx < 0 || idx + 1 >= args.length) return undefined;
  return args[idx + 1];
}

function readAllFlags(args: string[], flag: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < args.length - 1; i++) {
    if (args[i] === flag && args[i + 1]?.trim()) {
      out.push(args[i + 1].trim());
    }
  }
  return out;
}

/**
 * Pure HTTPS implementation of the official Zhihu Open Platform API
 * (https://developer.zhihu.com/api/v1/*) matching the exact JSON envelopes of
 * `zhihu-cli`, so Linux cloud servers (e.g. DigitalOcean Docker) require zero
 * local CLI binary.
 */
export function createZhihuHttpRunner(
  fetcher: typeof fetch = fetch,
): ZhihuRunner {
  return async (args: string[], env: ZhihuEnv) => {
    const secret = env.ZHIHU_ACCESS_SECRET?.trim();
    if (!secret) {
      throw Error("ZHIHU_ACCESS_SECRET is not configured");
    }

    const base = (env.ZHIHU_API_BASE_URL || ZHIHU_API_BASE).replace(/\/+$/, "");
    let endpoint = "";
    const params = new URLSearchParams();

    if (args[0] === "hot") {
      endpoint = "/api/v1/content/hot_list";
      const limit = readFlag(args, "--limit") || "12";
      params.set("Limit", limit);
    } else if (args[0] === "search" && args[1] === "zhihu") {
      endpoint = "/api/v1/content/zhihu_search";
      const query = readFlag(args, "--query") || "";
      const count = readFlag(args, "--count") || "10";
      params.set("Query", query);
      params.set("Count", count);
    } else if (args[0] === "question" && args[1] === "recommend") {
      endpoint = "/api/v1/user/question_recommendations";
      const query = readFlag(args, "--query");
      const count = readFlag(args, "--count") || "10";
      if (query && query.trim()) params.set("Query", query.trim());
      params.set("Count", count);
    } else if (args[0] === "question" && args[1] === "answers") {
      endpoint = "/api/v1/content/question_answers";
      const questionUrl = readFlag(args, "--question-url") || "";
      const offset = readFlag(args, "--offset") || "0";
      const limit = readFlag(args, "--limit") || "10";
      params.set("QuestionUrl", questionUrl);
      params.set("Offset", offset);
      params.set("Limit", limit);
    } else if (args[0] === "quota") {
      endpoint = "/api/v1/quota";
      const apiIds = readAllFlags(args, "--api-id");
      if (apiIds.length > 0) params.set("APIIDs", apiIds.join(","));
    } else {
      throw Error(`Unsupported Zhihu HTTP command: ${args.join(" ")}`);
    }

    const qs = params.toString();
    const url = qs ? `${base}${endpoint}?${qs}` : `${base}${endpoint}`;
    const timestamp = String(Math.floor(Date.now() / 1000));
    const timeoutRaw = readFlag(args, "--timeout") || "25s";
    const timeoutSec = Math.min(
      Math.max(parseInt(timeoutRaw.replace(/[^\d]/g, ""), 10) || 25, 5),
      45,
    );

    const res = await fetcher(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${secret}`,
        "X-Request-Timestamp": timestamp,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(timeoutSec * 1000),
    });

    const body = await res.text();
    if (!res.ok) {
      throw Error(`Zhihu HTTP ${res.status}: ${body.slice(0, 160)}`);
    }
    return body;
  };
}

export const zhihuHttpRunner: ZhihuRunner = createZhihuHttpRunner();

export function shouldUseZhihuHttp(
  env: ZhihuEnv,
  cliPath: string,
): boolean {
  if (env.ZHIHU_TRANSPORT === "http") return true;
  if (env.ZHIHU_TRANSPORT === "cli") return false;
  return !existsSync(cliPath);
}
