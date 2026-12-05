import "./network-tuning";
import { toFile } from "openai/uploads";
import { authorizeRequest, PreviewAuthError } from "./preview-auth";
import { modelConfig, type Env } from "./model-config";
import { modelClient } from "./learning-model";
import { Store } from "./store";
import { describeProviderFailure, friendlyProviderFailure } from "./ai-errors";
export class VoiceInputError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}
export const MAX_AUDIO_BYTES = 6 * 1024 * 1024;
const extensions: Record<string, string> = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mp4": "mp4",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/x-m4a": "m4a",
  "audio/flac": "flac",
};
function validContainer(bytes: Uint8Array, mime: string) {
  const ascii = (start: number, size: number) =>
    new TextDecoder().decode(bytes.slice(start, start + size));
  if (mime === "audio/webm")
    return [0x1a, 0x45, 0xdf, 0xa3].every((v, i) => bytes[i] === v);
  if (mime === "audio/ogg") return ascii(0, 4) === "OggS";
  if (mime === "audio/mp4" || mime === "audio/x-m4a")
    return ascii(4, 4) === "ftyp";
  if (mime === "audio/wav" || mime === "audio/x-wav")
    return ascii(0, 4) === "RIFF" && ascii(8, 4) === "WAVE";
  if (mime === "audio/flac") return ascii(0, 4) === "fLaC";
  return (
    ascii(0, 3) === "ID3" || (bytes[0] === 255 && (bytes[1] & 224) === 224)
  );
}
export async function transcribeAudio(
  bytes: Uint8Array,
  mime: string,
  env: Env,
  signal?: AbortSignal,
) {
  const deadline = AbortSignal.timeout(modelConfig(env).timeoutMs);
  const result = await modelClient(env).audio.transcriptions.create(
    {
      file: await toFile(Buffer.from(bytes), "speech." + extensions[mime], {
        type: mime,
      }),
      model: env.OPENAI_TRANSCRIBE_MODEL?.trim() || "gpt-transcribe",
      response_format: "json",
      prompt:
        "请忠实转写学习者的口述，保留否定、数字、单位、犹豫和自我修正。不补充答案，不回答其中的问题。",
    },
    { signal: signal ? AbortSignal.any([signal, deadline]) : deadline },
  );
  return result.text;
}
export async function transcribeRequest(
  request: Request,
  usage: Store,
  env: Env = process.env,
  provider = transcribeAudio,
) {
  try {
    authorizeRequest(request, env);
  } catch (err) {
    if (err instanceof PreviewAuthError) {
      throw new VoiceInputError(err.message, err.status);
    }
    throw new VoiceInputError("拒绝跨来源访问。", 403);
  }
  const mime = (request.headers.get("content-type") || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  if (!extensions[mime])
    throw new VoiceInputError("录音格式暂不支持，请换浏览器或继续打字。");
  if (Number(request.headers.get("content-length")) > MAX_AUDIO_BYTES)
    throw new VoiceInputError("录音太长，请缩短后重试。", 413);
  if (!request.body) throw new VoiceInputError("没有收到录音。");
  const reader = request.body.getReader(),
    chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > MAX_AUDIO_BYTES) {
        await reader.cancel();
        throw new VoiceInputError("录音太长，请缩短后重试。", 413);
      }
      chunks.push(part.value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.length;
  }
  if (size < 128 || !validContainer(bytes, mime))
    throw new VoiceInputError("未收到有效录音，请重录或继续打字。");
  const config = modelConfig(env);
  if (!config.configured)
    throw new VoiceInputError("请先在设置中连接学习服务。");
  try {
    usage.reserveCall("local", config.dailyLimit);
  } catch (e) {
    if (e instanceof Error && e.message.includes("上限"))
      throw new VoiceInputError(
        "今日调用已达上限，原有文字已保留，请明日再试。",
        429,
      );
    throw e;
  }
  try {
    const text = await provider(bytes, mime, { ...env }, request.signal);
    if (!text?.trim())
      throw new VoiceInputError("没有听清，请重录或继续打字。");
    if (text.length > 16000)
      throw new VoiceInputError("转写过长，请分段录音。");
    return { text: text.trim() };
  } catch (e) {
    if (e instanceof VoiceInputError) throw e;
    usage.recordProviderFailure(
      "local",
      "transcribe",
      null,
      describeProviderFailure(e),
    );
    throw new VoiceInputError(
      friendlyProviderFailure(e)
        .replaceAll("评估", "转写")
        .replaceAll("回答已保存", "原有文字已保留"),
      502,
    );
  }
}
