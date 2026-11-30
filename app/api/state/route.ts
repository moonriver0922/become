import { NextResponse } from "next/server";
import {
  getLearningStore,
  getUsageStore,
  getStore,
} from "../../../src/server/runtime";
import { learningState } from "../../../src/server/learning-app";
import { requireLocal } from "../../../src/server/gateway";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    requireLocal(request);
    return NextResponse.json(
      learningState(
        getLearningStore(),
        getUsageStore(),
        process.env,
        getStore(),
      ),
      {
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch {
    return NextResponse.json({ error: "无法读取本机记录。" }, { status: 403 });
  }
}
