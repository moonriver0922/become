import {
  LengthFinishReasonError,
  ContentFilterFinishReasonError,
} from "openai/core/error";
import OpenAI from "openai";
import { z } from "zod";
export const ProviderDiagnosticSchema = z
  .object({
    kind: z.enum([
      "timeout",
      "network",
      "rate_limit",
      "quota",
      "provider_unavailable",
      "invalid_request",
      "authentication",
      "model_access",
      "invalid_output",
      "cancelled",
      "unknown",
    ]),
    retryable: z.boolean(),
    status: z.number().int().optional(),
    code: z
      .string()
      .regex(/^[a-z][a-z0-9_]{0,79}$/)
      .optional(),
    parameter: z
      .string()
      .regex(/^[a-z][a-zA-Z0-9_.\[\]]{0,80}$/)
      .optional(),
    requestId: z
      .string()
      .regex(/^req_[A-Za-z0-9]{1,100}$/)
      .optional(),
    causeCode: z
      .string()
      .regex(/^[A-Z][A-Z0-9_]{0,39}$/)
      .optional(),
  })
  .strict();
export type ProviderDiagnostic = z.infer<typeof ProviderDiagnosticSchema>;
export class ProviderOutputError extends Error {
  constructor() {
    super("评估未返回可核验的结果，回答已保存，请重试。");
  }
}
const safe = (value: unknown, pattern: RegExp) =>
  typeof value === "string" && pattern.test(value) ? value : undefined;
export function describeProviderFailure(error: unknown): ProviderDiagnostic {
  let kind: ProviderDiagnostic["kind"] = "unknown",
    retryable = false;
  if (error instanceof OpenAI.APIConnectionTimeoutError) {
    kind = "timeout";
    retryable = true;
  } else if (error instanceof OpenAI.APIUserAbortError) {
    kind = "cancelled";
  } else if (error instanceof OpenAI.APIConnectionError) {
    kind = "network";
    retryable = true;
  } else if (error instanceof OpenAI.APIError) {
    if (error.status === 401) kind = "authentication";
    else if (error.status === 403 || error.status === 404)
      kind = "model_access";
    else if (error.status === 429) {
      kind = error.code === "insufficient_quota" ? "quota" : "rate_limit";
      retryable = kind === "rate_limit";
    } else if (error.status && error.status >= 500) {
      kind = "provider_unavailable";
      retryable = true;
    } else if (error.status === 408 || error.status === 409) {
      kind = "provider_unavailable";
      retryable = true;
    } else kind = "invalid_request";
  } else if (
    error instanceof ProviderOutputError ||
    error instanceof LengthFinishReasonError ||
    error instanceof ContentFilterFinishReasonError ||
    error instanceof z.ZodError
  ) {
    kind = "invalid_output";
    retryable = true;
  }
  const details =
    error instanceof OpenAI.APIError
      ? {
          status: error.status,
          code: safe(error.code, /^[a-z][a-z0-9_]{0,79}$/),
          parameter: safe(error.param, /^[a-z][a-zA-Z0-9_.\[\]]{0,80}$/),
          requestId: safe(error.requestID, /^req_[A-Za-z0-9]{1,100}$/),
        }
      : {};
  const causeCode =
    error instanceof OpenAI.APIConnectionError
      ? safe(
          (error.cause as { code?: unknown } | undefined)?.code,
          /^[A-Z][A-Z0-9_]{0,39}$/,
        )
      : undefined;
  return ProviderDiagnosticSchema.parse({
    kind,
    retryable,
    ...details,
    ...(causeCode ? { causeCode } : {}),
  });
}
export function friendlyProviderFailure(error: unknown): string {
  const kind = describeProviderFailure(error).kind;
  const messages: Record<ProviderDiagnostic["kind"], string> = {
    timeout: "评估等待超时，回答已保存，请重试。",
    network: "连接暂时中断，回答已保存，请重试。",
    rate_limit: "请求暂时受限，回答已保存，请稍后重试。",
    quota: "服务额度不足，回答已保存，请在设置中检查用量。",
    provider_unavailable: "评估服务暂时繁忙，回答已保存，请稍后重试。",
    invalid_request: "评估服务未接受请求，回答已保存。",
    authentication: "密钥验证失败，请检查设置；回答已保存。",
    model_access: "所选模型暂不可用，请检查设置；回答已保存。",
    invalid_output: "评估未返回可核验的结果，回答已保存，请重试。",
    cancelled: "评估已取消，回答已保存。",
    unknown: "评估暂未完成，回答已保存，请重试。",
  };
  if (kind === "unknown" && error instanceof Error) {
    if (error.message.startsWith("已达到今日 API 调用上限"))
      return "今日调用已达上限，回答已保存，可明日重试。";
    if (error.message.startsWith("请先") && error.message.includes("Key"))
      return "请先在设置中保存密钥；回答已保留。";
    if (error.message.startsWith("当前配置仅使用"))
      return "接口配置有误，请检查设置；回答已保存。";
  }
  return messages[kind];
}
