import {
  existsSync,
  readFileSync,
  writeFileSync,
  renameSync,
  chmodSync,
} from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { homedir } from "node:os";
export function saveApiKey(
  value: string,
  path = join(process.cwd(), ".env.local"),
) {
  const key = value.trim();
  if (!/^sk-[A-Za-z0-9_-]{8,500}$/.test(key))
    throw Error("请粘贴完整的 OpenAI API Key（以 sk- 开头）。");
  let text = existsSync(/*turbopackIgnore: true*/ path)
    ? readFileSync(/*turbopackIgnore: true*/ path, "utf8")
    : "";
  const settings: Record<string, string> = {
    OPENAI_API_KEY: key,
    OPENAI_MODEL: "gpt-6.1-sol",
    OPENAI_REASONING_EFFORT: "high",
    OPENAI_BASE_URL: "https://api.openai.com/v1",
    MODEL_MAX_OUTPUT_TOKENS: "8192",
    MODEL_TIMEOUT_MS: "120000",
  };
  for (const [name, v] of Object.entries(settings)) {
    const line = `${name}=${v}`;
    const regex = new RegExp(`^${name}=.*$`, "m");
    text = regex.test(text)
      ? text.replace(regex, line)
      : text.trimEnd() + "\n" + line + "\n";
  }
  const staged = path + "." + randomUUID() + ".tmp";
  writeFileSync(staged, text, { mode: 0o600 });
  renameSync(staged, path);
  chmodSync(path, 0o600);
  if (path === join(process.cwd(), ".env.local"))
    Object.assign(process.env, settings);
}
const binary = join(
  homedir(),
  "Library/Application Support/zhihu-cli/current/zhihu-cli",
);
async function cli(args: string[], secret?: string): Promise<boolean> {
  return new Promise((resolve) => {
    const child = spawn(binary, args, {
      stdio: ["pipe", "pipe", "pipe"],
      timeout: 60000,
      env: process.env,
    });
    let stdout = "";
    child.stdout.on("data", (chunk) => {
      if (stdout.length < 100000) stdout += chunk.toString();
    });
    child.stderr.resume();
    child.on("error", () => resolve(false));
    child.on("close", (code) => {
      try {
        resolve(code === 0 && JSON.parse(stdout).ok !== false);
      } catch {
        resolve(false);
      }
    });
    child.stdin.on("error", () => {});
    child.stdin.end(secret ? secret + "\n" : undefined);
  });
}
export async function configureZhihu(value: string) {
  const secret = value.trim();
  if (secret.length < 8 || secret.length > 1000 || /[\r\n\s]/.test(secret))
    throw Error("请粘贴完整的 Access Secret。");
  if (!existsSync(binary)) throw Error("未找到已安装的知乎 CLI。");
  if (!(await cli(["auth", "set", "--secret-stdin"], secret)))
    throw Error("知乎凭证配置失败，请检查 Access Secret 或本机钥匙串权限。");
  if (!(await cli(["auth", "status", "--verify"])))
    throw Error("知乎凭证已保存，但在线验证未完成，请检查网络后重试。");
  if (!(await cli(["me", "contents", "--type", "all", "--limit", "1"])))
    throw Error("知乎在线验证通过，但最小业务请求未完成；暂不报告初始化成功。");
  return { authenticated: true, verifiedAt: Date.now() };
}
