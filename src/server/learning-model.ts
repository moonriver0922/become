import dns from "node:dns";
import net from "node:net";
import OpenAI from "openai";
import { z } from "zod";
import { zodTextFormat } from "openai/helpers/zod";
import { modelConfig, type Env } from "./model-config";
import { ProviderOutputError } from "./ai-errors";
import { SYSTEM_POLICY } from "./learning-policy";
import { PROMPT_VERSION } from "../domain/general";

// Avoid macOS/TUN IPv6 stalls that trigger Undici's 10s connect timeout.
try {
  dns.setDefaultResultOrder("ipv4first");
  if (typeof net.setDefaultAutoSelectFamilyAttemptTimeout === "function") {
    net.setDefaultAutoSelectFamilyAttemptTimeout(500);
  }
} catch {}

const FAST_STAGES = new Set([
  "plan",
  "guide",
  "coach",
  "transfer",
  "review_transfer",
]);

export function stageEffort(stage: string, configured: string): string {
  if (configured === "auto" || configured === "none" || configured === "low") {
    return configured;
  }
  return FAST_STAGES.has(stage) ? "low" : configured;
}
export function modelClient(env: Env = process.env, fetcher?: typeof fetch) {
  const c = modelConfig(env);
  if (!c.configured) throw Error("请先在设置中粘贴 API Key。");
  if (
    env.OPENAI_BASE_URL &&
    env.OPENAI_BASE_URL !== "https://api.openai.com/v1"
  )
    throw Error("请使用已约定的 OpenAI 官方接口。");
  return new OpenAI({
    apiKey: env.OPENAI_API_KEY!.trim(),
    baseURL: "https://api.openai.com/v1",
    project: env.OPENAI_PROJECT_ID || undefined,
    organization: env.OPENAI_ORGANIZATION_ID || undefined,
    maxRetries: 0,
    ...(fetcher ? { fetch: fetcher } : {}),
    timeout: c.timeoutMs,
  });
}
export async function structured<T extends z.ZodType>(
  stage: string,
  schema: T,
  instruction: string,
  envelope: unknown,
  env: Env = process.env,
  signal?: AbortSignal,
  fetcher?: typeof fetch,
) {
  const c = modelConfig(env);
  const effectiveEffort = stageEffort(stage, c.effort);
  const deadline = AbortSignal.timeout(c.timeoutMs);
  const combined = signal ? AbortSignal.any([signal, deadline]) : deadline;
  const stream = modelClient(env, fetcher).responses.stream(
    {
      model: c.model,
      ...(effectiveEffort === "auto"
        ? {}
        : {
            reasoning: {
              effort: effectiveEffort as
                | "none"
                | "low"
                | "medium"
                | "high"
                | "xhigh",
            },
          }),
      store: false,
      max_output_tokens: c.maxOutputTokens,
      input: [
        {
          role: "system",
          content:
            SYSTEM_POLICY + "\nCURRENT STAGE: " + stage + "\n" + instruction,
        },
        { role: "user", content: JSON.stringify(envelope) },
      ],
      text: { format: zodTextFormat(schema, "learning_" + stage) },
    },
    { signal: combined },
  );
  const response = await stream.finalResponse().catch((error: unknown) => {
    if (deadline.aborted && !signal?.aborted)
      throw new OpenAI.APIConnectionTimeoutError();
    throw error;
  });
  if (response.status !== "completed" || !response.output_parsed)
    throw new ProviderOutputError();
  return {
    value: schema.parse(response.output_parsed) as z.infer<T>,
    stamp: {
      model: response.model,
      effort: effectiveEffort,
      promptVersion: PROMPT_VERSION,
      at: Date.now(),
    },
  };
}
export async function compatibility(env: Env, signal?: AbortSignal) {
  return structured(
    "compatibility",
    z.object({ ready: z.boolean() }).strict(),
    "Return ready true. This is only a structured output compatibility check.",
    {},
    env,
    signal,
  );
}
export async function accountModels(env: Env = process.env) {
  const list = await modelClient(env).models.list();
  return [...new Set(list.data.map((m) => m.id))].sort();
}
