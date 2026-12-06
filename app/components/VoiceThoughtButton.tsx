"use client";

import { useEffect, useRef, useState } from "react";
import {
  VoiceRecorder,
  type RecordingPort,
  type StreamPort,
  type VoiceState,
} from "../../src/client/voice-recorder";
import { IconMic, IconStop } from "./Icons";

type Props = {
  disabled?: boolean;
  onTranscript: (text: string) => void;
};

function pickMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "audio/webm";
  for (const mime of ["audio/webm", "audio/mp4", "audio/ogg"]) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return "audio/webm";
}

/**
 * Reuses the existing VoiceRecorder lifecycle controller & /api/transcribe
 * endpoint with explicit Stop -> Send / Discard confirmation (D-019).
 */
export default function VoiceThoughtButton({ disabled, onTranscript }: Props) {
  const [supported, setSupported] = useState(false);
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [message, setMessage] = useState("");
  const recRef = useRef<VoiceRecorder | null>(null);
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  useEffect(() => {
    const ok =
      typeof window !== "undefined" &&
      typeof navigator !== "undefined" &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== "undefined";
    setSupported(ok);
    if (!ok) return;

    const rec = new VoiceRecorder({
      getStream: () =>
        navigator.mediaDevices.getUserMedia({ audio: true }) as Promise<StreamPort>,
      createRecorder: (stream) => {
        const mime = pickMimeType();
        const mr = new MediaRecorder(stream as unknown as MediaStream, {
          mimeType: mime,
        });
        const port: RecordingPort = {
          mimeType: mr.mimeType || mime,
          onChunk: (h) => {
            mr.ondataavailable = (ev) => {
              if (ev.data && ev.data.size > 0) h(ev.data);
            };
          },
          onStop: (h) => {
            mr.onstop = () => h();
          },
          onError: (h) => {
            mr.onerror = () => h();
          },
          start: () => mr.start(1000),
          stop: () => mr.stop(),
        };
        return port;
      },
      transcribe: async (blob, signal) => {
        const mime = (blob.type || "audio/webm").split(";")[0].trim();
        const res = await fetch("/api/transcribe", {
          method: "POST",
          headers: { "Content-Type": mime },
          body: blob,
          signal,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "转写未完成，请重试或继续打字。");
        }
        return String(data.text || "");
      },
      onTranscript: (text) => onTranscriptRef.current(text),
      onState: (st, msg) => {
        setVoiceState(st);
        setMessage(msg || "");
      },
    });
    recRef.current = rec;
    return () => {
      rec.dispose();
      recRef.current = null;
    };
  }, []);

  if (!supported) return null;

  return (
    <div className="js-voice-wrap">
      {voiceState === "recording" ? (
        <div className="js-row" style={{ gap: 6 }}>
          <button
            type="button"
            className="js-btn js-btn-voice is-recording"
            onClick={() => recRef.current?.stop(false)}
          >
            <IconStop size={13} />
            <span>停止录音</span>
          </button>
          <button
            type="button"
            className="js-text-btn"
            style={{ fontSize: 12.5 }}
            onClick={() => recRef.current?.cancel()}
          >
            取消
          </button>
        </div>
      ) : voiceState === "recorded" ? (
        <div className="js-row" style={{ gap: 6 }}>
          <button
            type="button"
            className="js-btn js-btn-soft"
            style={{ minHeight: 34, padding: "0 12px", fontSize: 13 }}
            onClick={() => recRef.current?.send()}
          >
            发送转写
          </button>
          <button
            type="button"
            className="js-text-btn"
            style={{ fontSize: 12.5 }}
            onClick={() => recRef.current?.cancel()}
          >
            丢弃
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="js-btn js-btn-voice"
          disabled={
            disabled ||
            voiceState === "permission" ||
            voiceState === "stopping" ||
            voiceState === "transcribing"
          }
          onClick={() => void recRef.current?.start()}
          title="口述你的想法，转文字后可自由修改"
        >
          <IconMic size={14} />
          <span>
            {voiceState === "transcribing"
              ? "转写中…"
              : voiceState === "permission"
                ? "请求麦克风…"
                : "口述想法"}
          </span>
        </button>
      )}
      {message && (
        <span
          className={voiceState === "error" ? "js-error" : "js-muted"}
          style={{ fontSize: 12 }}
        >
          {message}
        </span>
      )}
    </div>
  );
}
