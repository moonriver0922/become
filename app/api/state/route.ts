import { NextResponse } from "next/server";
import {
  getLearningStore,
  getUsageStore,
  getStore,
} from "../../../src/server/runtime";
import { learningState } from "../../../src/server/learning-app";
import {
  authorizeRequest,
  PreviewAuthError,
} from "../../../src/server/preview-auth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    const auth = authorizeRequest(request, process.env);
    return NextResponse.json(
      learningState(
        getLearningStore(),
        getUsageStore(),
        process.env,
        getStore(),
        auth.owner,
      ),
      {
        headers: { "Cache-Control": "no-store" },
      },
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
