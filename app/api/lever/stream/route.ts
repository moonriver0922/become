import "../../../../src/server/network-tuning";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { friendlyProviderFailure } from "../../../../src/server/ai-errors";
import {
  ActionInputError,
  leverCompareThoughtStream,
  type LeverCompareStreamEvent,
} from "../../../../src/server/lever-app";
import {
  authorizeRequest,
  PreviewAuthError,
} from "../../../../src/server/preview-auth";
import { getLeverStore, getUsageStore } from "../../../../src/server/runtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let owner = "local";
  let setCookieHeader: string | undefined;
  try {
    const auth = authorizeRequest(request, process.env);
    owner = auth.owner;
    setCookieHeader = auth.setCookieHeader;
  } catch (err) {
    if (err instanceof PreviewAuthError) {
      return NextResponse.json(
        { error: err.message, requiresUnlock: err.requiresUnlock },
        { status: err.status, headers: { "Cache-Control": "no-store" } },
      );
    }
    return NextResponse.json({ error: "拒绝跨来源访问。" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "请求内容格式有误，请重试。" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const encoder = new TextEncoder();
  const abortController = new AbortController();
  const onReqAbort = () => abortController.abort();
  request.signal.addEventListener("abort", onReqAbort, { once: true });

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      // Flush SSE headers immediately (<5ms) so browsers & reverse proxies never stall waiting for first token
      try {
        controller.enqueue(encoder.encode(": connected\n\n"));
      } catch {
        closed = true;
      }
      const send = (ev: LeverCompareStreamEvent) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(ev)}\n\n`));
        } catch {
          closed = true;
        }
      };

      try {
        await leverCompareThoughtStream(
          body,
          getLeverStore(),
          getUsageStore(),
          process.env,
          send,
          { signal: abortController.signal },
          owner,
        );
      } catch (error) {
        if (!abortController.signal.aborted) {
          if (error instanceof ActionInputError) {
            send({ type: "error", error: error.message });
          } else if (error instanceof ZodError) {
            send({ type: "error", error: friendlyProviderFailure(error) });
          } else {
            const msg =
              error instanceof Error &&
              !/SQLITE|constraint|fault|database|ENOENT/i.test(error.message)
                ? error.message
                : "操作暂未完成，请重试。";
            send({ type: "error", error: msg });
          }
        }
      } finally {
        request.signal.removeEventListener("abort", onReqAbort);
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
            // Stream already closed by client disconnect
          }
        }
      }
    },
    cancel() {
      abortController.abort();
    },
  });

  const headers: Record<string, string> = {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  };
  if (setCookieHeader) {
    headers["Set-Cookie"] = setCookieHeader;
  }

  return new Response(stream, { status: 200, headers });
}
