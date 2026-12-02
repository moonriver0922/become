import "../../../src/server/network-tuning";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import {
  getLearningStore,
  getUsageStore,
  getStore,
} from "../../../src/server/runtime";
import { learningAction } from "../../../src/server/learning-app";
import { requireLocal } from "../../../src/server/gateway";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  try {
    requireLocal(request);
  } catch {
    return NextResponse.json({ error: "拒绝跨来源访问。" }, { status: 403 });
  }
  try {
    return NextResponse.json(
      await learningAction(
        await request.json(),
        getLearningStore(),
        getUsageStore(),
        process.env,
        undefined,
        request.signal,
        getStore(),
      ),
      {
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch (error) {
    const message =
      error instanceof ZodError
        ? "输入尚未完整，请检查后重试。"
        : error instanceof Error &&
            !/SQLITE|constraint|fault|database|ENOENT/i.test(error.message)
          ? error.message
          : "操作未完成，请重试。";
    return NextResponse.json(
      { error: message },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
}
