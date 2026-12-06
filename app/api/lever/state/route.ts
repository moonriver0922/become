import { NextResponse } from "next/server";
import { getLeverStore, getUsageStore } from "../../../../src/server/runtime";
import { leverState } from "../../../../src/server/lever-app";
import {
  authorizeRequest,
  PreviewAuthError,
} from "../../../../src/server/preview-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = authorizeRequest(request, process.env);
    const headers: Record<string, string> = { "Cache-Control": "no-store" };
    if (auth.setCookieHeader) {
      headers["Set-Cookie"] = auth.setCookieHeader;
    }
    return NextResponse.json(
      leverState(getLeverStore(), getUsageStore(), process.env, auth.owner),
      { headers },
    );
  } catch (err) {
    if (err instanceof PreviewAuthError) {
      return NextResponse.json(
        { error: err.message, requiresUnlock: err.requiresUnlock },
        { status: err.status, headers: { "Cache-Control": "no-store" } },
      );
    }
    return NextResponse.json({ error: "无法读取本机记录。" }, { status: 403 });
  }
}
