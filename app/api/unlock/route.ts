import { NextResponse } from "next/server";
import {
  buildLogoutCookie,
  PreviewAuthError,
  unlockWithInviteCode,
  verifyHostAndOrigin,
} from "../../../src/server/preview-auth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as { code?: unknown };
    const code = typeof body.code === "string" ? body.code : "";
    const { cookieHeader } = unlockWithInviteCode(request, code, process.env);
    return NextResponse.json(
      { ok: true },
      {
        headers: {
          "Cache-Control": "no-store",
          "Set-Cookie": cookieHeader,
        },
      },
    );
  } catch (err) {
    if (err instanceof PreviewAuthError) {
      return NextResponse.json(
        { error: err.message, requiresUnlock: err.requiresUnlock },
        { status: err.status, headers: { "Cache-Control": "no-store" } },
      );
    }
    return NextResponse.json(
      { error: "无法验证试玩口令，请重试。" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { secure } = verifyHostAndOrigin(request, process.env);
    return NextResponse.json(
      { ok: true },
      {
        headers: {
          "Cache-Control": "no-store",
          "Set-Cookie": buildLogoutCookie(secure),
        },
      },
    );
  } catch (err) {
    if (err instanceof PreviewAuthError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.status, headers: { "Cache-Control": "no-store" } },
      );
    }
    return NextResponse.json({ error: "退出未完成。" }, { status: 403 });
  }
}
