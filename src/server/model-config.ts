import { z } from "zod";
import {
  existsSync,
  readFileSync,
  writeFileSync,
  renameSync,
  chmodSync,
  unlinkSync,
} from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { safeConfig } from "./gateway";
export type Env = Record<string, string | undefined>;
export const effortSchema = z.enum([
  "auto",
  "none",
  "low",
  "medium",
  "high",
  "xhigh",
]);
export const modelInput = z
  .object({
    model: z
      .string()
      .trim()
      .min(1)
      .max(150)
      .regex(/^[A-Za-z0-9][A-Za-z0-9._:/-]*$/),
    effort: effortSchema,
    key: z.string().trim().max(600).default(""),
  })
  .strict();
export function modelConfig(env: Env = process.env) {
  const model = modelInput.shape.model.parse(env.OPENAI_MODEL || "gpt-6.2-sol");
  const effort = effortSchema.parse(env.OPENAI_REASONING_EFFORT || "medium");
  return { ...safeConfig(env), model, effort };
}
export async function configureModel(
  raw: unknown,
  env: Env = process.env,
  path = join(process.cwd(), ".env.local"),
  verify: (candidate: Env) => Promise<unknown>,
) {
  const input = modelInput.parse(raw);
  if (input.key && !/^sk-[A-Za-z0-9_-]{8,500}$/.test(input.key))
    throw Error("请粘贴完整的 OpenAI API Key。");
  const candidate = {
    ...env,
    OPENAI_API_KEY: input.key || env.OPENAI_API_KEY,
    OPENAI_MODEL: input.model,
    OPENAI_REASONING_EFFORT: input.effort,
    OPENAI_BASE_URL: "https://api.openai.com/v1",
  };
  if (!candidate.OPENAI_API_KEY) throw Error("请先粘贴 API Key。");
  await verify(candidate);
  let text = existsSync(/*turbopackIgnore: true*/ path)
    ? readFileSync(/*turbopackIgnore: true*/ path, "utf8")
    : "";
  const values = {
    OPENAI_API_KEY: candidate.OPENAI_API_KEY,
    OPENAI_MODEL: input.model,
    OPENAI_REASONING_EFFORT: input.effort,
    OPENAI_BASE_URL: candidate.OPENAI_BASE_URL,
  };
  for (const [name, value] of Object.entries(values)) {
    const pattern = new RegExp(`^${name}=.*$`, "gm");
    text = pattern.test(text)
      ? text.replace(pattern, `${name}=${value}`)
      : text.trimEnd() + `\n${name}=${value}\n`;
  }
  const staged = path + "." + randomUUID() + ".tmp";
  try {
    writeFileSync(staged, text, { mode: 0o600 });
    chmodSync(staged, 0o600);
    renameSync(staged, path);
  } catch (e) {
    if (existsSync(staged)) unlinkSync(staged);
    throw e;
  }
  Object.assign(env, values);
  return modelConfig(env);
}
