import "../../../src/server/network-tuning";
import { NextResponse } from "next/server";
import { getUsageStore } from "../../../src/server/runtime";
import {
  transcribeRequest,
  VoiceInputError,
} from "../../../src/server/transcription";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  try {
    return NextResponse.json(
      await transcribeRequest(request, getUsageStore()),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return NextResponse.json(
      {
        error:
          e instanceof VoiceInputError
            ? e.message
            : "转写未完成，原有文字已保留，请重试。",
      },
      {
        status: e instanceof VoiceInputError ? e.status : 400,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
