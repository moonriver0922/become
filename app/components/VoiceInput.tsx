"use client";
import { useEffect, useRef, useState } from "react";
import {
  VoiceRecorder,
  type VoiceState,
  type RecordingPort,
} from "../../src/client/voice-recorder";
export function RecordedAudioActions({
  onSend,
  onDiscard,
}: {
  onSend: () => void;
  onDiscard: () => void;
}) {
  return (
    <>
      <button type="button" className="secondary" onClick={onSend}>
        发送转写
      </button>
      <button type="button" className="text-button" onClick={onDiscard}>
        丢弃
      </button>
    </>
  );
}
export default function VoiceInput({
  onText,
  onActiveChange,
  disabled = false,
}: {
  onText: (text: string) => boolean | void;
  onActiveChange?: (active: boolean) => void;
  disabled?: boolean;
}) {
  const [state, setState] = useState<VoiceState>("idle"),
    [message, setMessage] = useState(""),
    [supported, setSupported] = useState(false);
  const controller = useRef<VoiceRecorder | null>(null),
    callbacks = useRef({ onText, onActiveChange });
  callbacks.current = { onText, onActiveChange };
  useEffect(() => {
    const available =
      !!navigator.mediaDevices?.getUserMedia &&
      typeof MediaRecorder !== "undefined";
    setSupported(available);
    if (!available) return;
    controller.current = new VoiceRecorder({
      getStream: () => navigator.mediaDevices.getUserMedia({ audio: true }),
      createRecorder: (stream) => {
        const mime = [
          "audio/webm;codecs=opus",
          "audio/mp4",
          "audio/ogg;codecs=opus",
        ].find((type) => MediaRecorder.isTypeSupported(type));
        const recorder = new MediaRecorder(
          stream as MediaStream,
          mime ? { mimeType: mime } : undefined,
        );
        const port: RecordingPort = {
          mimeType: recorder.mimeType,
          onChunk: (fn) =>
            recorder.addEventListener("dataavailable", (e) => fn(e.data)),
          onStop: (fn) => recorder.addEventListener("stop", fn),
          onError: (fn) => recorder.addEventListener("error", fn),
          start: () => recorder.start(1000),
          stop: () => {
            if (recorder.state !== "inactive") recorder.stop();
          },
        };
        return port;
      },
      transcribe: async (blob, signal) => {
        try {
          const response = await fetch("/api/transcribe", {
            method: "POST",
            headers: { "Content-Type": blob.type },
            body: blob,
            signal,
          });
          const result = await response.json();
          if (!response.ok) throw Error(result.error || "转写未完成，请重试。");
          return String(result.text || "");
        } catch (e) {
          if (e instanceof Error && e.name === "AbortError") throw e;
          if (e instanceof TypeError)
            throw Error("转写连接中断，原有文字已保留。");
          throw e;
        }
      },
      onTranscript: (text) => {
        if (callbacks.current.onText(text) === false)
          throw Error("文字太长了，请先精简输入框再分段录音。");
      },
      onState: (next, note) => {
        setState(next);
        setMessage(note || "");
        callbacks.current.onActiveChange?.(
          [
            "permission",
            "recording",
            "stopping",
            "recorded",
            "transcribing",
          ].includes(next),
        );
      },
    });
    return () => {
      controller.current?.dispose();
      controller.current = null;
    };
  }, []);
  useEffect(() => {
    if (disabled) controller.current?.cancel();
  }, [disabled]);
  const active = [
    "permission",
    "recording",
    "stopping",
    "recorded",
    "transcribing",
  ].includes(state);
  return (
    <div className="voice-control">
      <div className="voice-actions">
        {!active ? (
          <button
            type="button"
            className="voice-button"
            disabled={disabled || !supported}
            title={
              supported
                ? "点击后请求麦克风；停止后发送到 OpenAI 转写，文字可编辑"
                : "当前浏览器不支持录音，可继续打字"
            }
            onClick={() => void controller.current?.start()}
          >
            <svg
              aria-hidden="true"
              width="16"
              height="18"
              viewBox="0 0 16 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <rect x="5" y="1" width="6" height="11" rx="3" />
              <path d="M2 8v2a6 6 0 0012 0V8M8 16v3M4 19h8" />
            </svg>
            语音输入
          </button>
        ) : (
          <>
            <span
              className={state === "recording" ? "recording-label" : "caption"}
              role="status"
            >
              {state === "permission"
                ? "等待麦克风授权…"
                : state === "recording"
                  ? "正在录音 · 最长90秒"
                  : state === "recorded"
                    ? "录音已结束，尚未发送"
                    : state === "stopping"
                      ? "正在结束录音…"
                      : "正在转成文字…"}
            </span>
            {state === "recording" && (
              <button
                type="button"
                className="secondary"
                onClick={() => controller.current?.stop()}
              >
                停止并转写
              </button>
            )}
            {state === "recorded" ? (
              <RecordedAudioActions
                onSend={() => controller.current?.send()}
                onDiscard={() => controller.current?.cancel()}
              />
            ) : (
              <button
                type="button"
                className="text-button"
                onClick={() => controller.current?.cancel()}
              >
                取消
              </button>
            )}
          </>
        )}
      </div>
      {message && (
        <p
          className={state === "error" ? "error" : "caption"}
          role={state === "error" ? "alert" : "status"}
        >
          {message}
        </p>
      )}
      {state === "recording" && (
        <p className="caption">
          停止后发送到 OpenAI 转写；转写后可修改，不会自动提交。
        </p>
      )}
    </div>
  );
}
