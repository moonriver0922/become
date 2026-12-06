import "../../../../src/server/network-tuning";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getLeverStore, getUsageStore } from "../../../../src/server/runtime";
import { leverAction } from "../../../../src/server/lever-app";
import {
  authorizeRequest,
  PreviewAuthError,
} from "../../../../src/server/preview-auth";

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

  const baseHeaders: Record<string, string> = { "Cache-Control": "no-store" };
  if (setCookieHeader) {
    baseHeaders["Set-Cookie"] = setCookieHeader;
  }

  try {
    const body = await request.json();
    const res = await leverAction(
      body,
      getLeverStore(),
      getUsageStore(),
      process.env,
      { signal: request.signal },
      owner,
    );
    return NextResponse.json(res, {
      headers: baseHeaders,
    });
  } catch (error) {
    const message =
      error instanceof ZodError
        ? "输入尚未完整，请检查后重试。"
        : error instanceof Error &&
            !/SQLITE|constraint|fault|database|ENOENT/i.test(error.message)
          ? error.message
          : "操作暂未完成，请重试。";
    return NextResponse.json(
      { error: message },
      { status: 400, headers: baseHeaders },
    );
  }
}
