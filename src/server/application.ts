import { describeProviderFailure } from "./ai-errors";
import { z } from "zod";
import { Store } from "./store";
import {
  evaluate,
  tutor,
  safeConfig,
  requireLocal,
  safeFailure,
} from "./gateway";
import { saveApiKey, configureZhihu } from "./settings";
import { guidedTask, sources, reference } from "../content/pilot";
import { matchSources } from "../domain/learning";
export const OWNER = "local";
export function appState(
  store: Store,
  env: Record<string, string | undefined> = process.env,
) {
  const state = store.snapshot(OWNER);
  return {
    ...state,
    config: safeConfig(env),
    sources: matchSources(
      sources,
      !state.needsConsolidation &&
        state.evidence.some(
          (e) => e.kind === "Independent" || e.kind === "Retained",
        ),
    ),
    reference,
  };
}
function reportFailure(
  store: Store,
  operation: "evaluate" | "coach" | "testConnection",
  error: unknown,
  attemptId: string | null = null,
) {
  const info = describeProviderFailure(error);
  if (info.kind === "cancelled") return;
  try {
    store.recordProviderFailure(OWNER, operation, attemptId, info);
  } catch {
    /* Failure diagnostics must not replace the original error or discard saved work. */
  }
}
export async function handleAction(
  request: Request,
  store: Store,
  env: Record<string, string | undefined> = process.env,
  models: { evaluate?: typeof evaluate; tutor?: typeof tutor } = {},
) {
  requireLocal(request);
  if (!request.headers.get("content-type")?.includes("application/json"))
    throw Error("请使用本机应用提交。");
  const text = await request.text();
  if (text.length > 20000) throw Error("输入过长，请缩短后重试。");
  const body = z
    .object({
      op: z.string().min(1).max(120),
      action: z.string().max(30),
      sessionId: z.string().nullable().optional(),
      input: z.unknown().optional(),
    })
    .strict()
    .parse(JSON.parse(text));
  let result: { id: string; attemptId?: string } | undefined;
  let message: string | undefined;
  if (body.action === "configure") {
    const { key } = z.object({ key: z.string().max(1000) }).parse(body.input);
    saveApiKey(key);
    message = "Key 已保存在本机，模型已设置为 GPT-6.1 Sol / high。";
  } else if (body.action === "configureZhihu") {
    const { secret } = z
      .object({ secret: z.string().max(1000) })
      .parse(body.input);
    await configureZhihu(secret);
    message = "知乎 CLI 已通过凭证验证和最小业务请求；初始化完成。";
  } else if (body.action === "testConnection") {
    if (!safeConfig(env).configured) throw Error("请先粘贴 API Key。");
    store.reserveCall(OWNER, safeConfig(env).dailyLimit);
    try {
      await (models.evaluate ?? evaluate)(
        guidedTask,
        {
          marketA: 80,
          marketB: 40,
          larger: "A",
          priceOnly: "unknown",
          explanation:
            "市值等于每股价格乘以总股本。青禾80亿元、远山40亿元。只有股价而无总股本，不能判断市值；股价或市值本身也不能说明低估或值得投资。",
        },
        request.signal,
        env,
      );
      message =
        "连接测试通过：GPT-6.1 Sol / high 已返回可验证的结构化结果。本测试不产生学习证据。";
    } catch (e) {
      reportFailure(store, "testConnection", e);
      throw Error(safeFailure(e));
    }
  } else if (body.action === "coach") {
    if (!body.sessionId) throw Error("缺少练习记录。");
    if (!safeConfig(env).configured)
      throw Error("请先粘贴 OpenAI API Key；固定讲解仍可使用。");
    const { text } = z
      .object({ text: z.string().trim().min(1).max(1500) })
      .parse(body.input);
    const turn = store.beginCoach(OWNER, body.sessionId, text);
    try {
      store.reserveCall(OWNER, safeConfig(env).dailyLimit);
      const reply = await (models.tutor ?? tutor)(text, request.signal, env);
      store.finishCoach(OWNER, body.sessionId, turn.id, reply);
    } catch (e) {
      reportFailure(store, "coach", e);
      throw Error(safeFailure(e));
    }
  } else if (body.action === "evaluate") {
    const { attemptId } = z.object({ attemptId: z.string() }).parse(body.input);
    if (!safeConfig(env).configured)
      throw Error("请先粘贴 API Key；原始答案已保存。");
    const claim = store.claim(OWNER, attemptId);
    try {
      store.reserveCall(OWNER, safeConfig(env).dailyLimit);
      const response = await (models.evaluate ?? evaluate)(
        claim.task,
        claim.attempt.answer,
        request.signal,
        env,
      );
      store.finish(
        OWNER,
        attemptId,
        claim.token,
        response.judgment,
        response.model,
      );
    } catch (e) {
      const message = safeFailure(e);
      store.fail(OWNER, attemptId, claim.token, message);
      reportFailure(store, "evaluate", e, attemptId);
      throw Error(message);
    }
  } else {
    result = store.command(
      OWNER,
      body.op,
      body.action,
      body.sessionId ?? null,
      body.input ?? {},
    );
  }
  return { state: appState(store, env), result, message };
}
