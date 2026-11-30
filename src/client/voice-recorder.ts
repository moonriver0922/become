export type VoiceState =
  | "idle"
  | "permission"
  | "recording"
  | "stopping"
  | "recorded"
  | "transcribing"
  | "error";
export type StreamPort = { getTracks: () => { stop: () => void }[] };
export type RecordingPort = {
  mimeType: string;
  onChunk: (handler: (blob: Blob) => void) => void;
  onStop: (handler: () => void) => void;
  onError: (handler: () => void) => void;
  start: () => void;
  stop: () => void;
};
type Dependencies = {
  getStream: () => Promise<StreamPort>;
  createRecorder: (stream: StreamPort) => RecordingPort;
  transcribe: (blob: Blob, signal: AbortSignal) => Promise<string>;
  onTranscript: (text: string) => void;
  onState: (state: VoiceState, message?: string) => void;
  setTimer?: (handler: () => void, ms: number) => unknown;
  clearTimer?: (id: unknown) => void;
  maxMs?: number;
  maxBytes?: number;
};
export class VoiceRecorder {
  private epoch = 0;
  private disposed = false;
  private stream: StreamPort | null = null;
  private recorder: RecordingPort | null = null;
  private timer: unknown;
  private abort: AbortController | null = null;
  private state: VoiceState = "idle";
  private sendRequested = false;
  private pendingBlob: Blob | null = null;
  constructor(private deps: Dependencies) {}
  private emit(state: VoiceState, message?: string) {
    this.state = state;
    if (!this.disposed) this.deps.onState(state, message);
  }
  private release() {
    if (this.timer !== undefined) {
      (
        this.deps.clearTimer ||
        ((id) => clearTimeout(id as ReturnType<typeof setTimeout>))
      )(this.timer);
      this.timer = undefined;
    }
    const stream = this.stream;
    this.stream = null;
    stream?.getTracks().forEach((t) => t.stop());
  }
  async start() {
    if (
      this.disposed ||
      [
        "permission",
        "recording",
        "stopping",
        "recorded",
        "transcribing",
      ].includes(this.state)
    )
      return;
    const epoch = ++this.epoch;
    this.sendRequested = false;
    this.pendingBlob = null;
    this.emit("permission");
    try {
      const stream = await this.deps.getStream();
      if (this.disposed || epoch !== this.epoch) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.stream = stream;
      const recorder = this.deps.createRecorder(stream);
      this.recorder = recorder;
      const chunks: Blob[] = [];
      let size = 0;
      recorder.onChunk((blob) => {
        if (epoch !== this.epoch || this.disposed) return;
        size += blob.size;
        if (size > (this.deps.maxBytes || 6 * 1024 * 1024)) {
          this.cancel();
          this.emit("error", "录音太长了，请缩短后重录。");
          return;
        }
        chunks.push(blob);
      });
      recorder.onError(() => {
        if (epoch !== this.epoch) return;
        this.cancel();
        this.emit("error", "录音中断，可重试或继续打字。");
      });
      let stopped = false;
      recorder.onStop(() => {
        if (stopped) return;
        stopped = true;
        if (epoch !== this.epoch || this.disposed) return;
        this.release();
        this.recorder = null;
        this.pendingBlob = new Blob(chunks, {
          type: recorder.mimeType || chunks[0]?.type || "audio/webm",
        });
        if (this.sendRequested) this.send();
        else this.emit("recorded", "录音已结束，确认后再发送转写。");
      });
      recorder.start();
      this.emit("recording");
      this.timer = (this.deps.setTimer || ((fn, ms) => setTimeout(fn, ms)))(
        () => this.stop(false),
        this.deps.maxMs || 90000,
      );
    } catch (e) {
      if (epoch !== this.epoch || this.disposed) return;
      this.release();
      const name = e instanceof Error ? e.name : "";
      this.emit(
        "error",
        name === "NotAllowedError"
          ? "未获准使用麦克风，可以继续打字。"
          : name === "NotFoundError"
            ? "未找到麦克风，可以继续打字。"
            : "无法开始录音，可重试或继续打字。",
      );
    }
  }
  stop(send = true) {
    if (this.state !== "recording" || !this.recorder) return;
    this.sendRequested = send;
    this.emit("stopping");
    try {
      this.recorder.stop();
    } catch {
      this.cancel();
      this.emit("error", "录音中断，请重试。");
    }
  }
  send() {
    if (this.disposed || !this.pendingBlob) return;
    const blob = this.pendingBlob;
    this.pendingBlob = null;
    void this.upload(blob, this.epoch);
  }
  private async upload(blob: Blob, epoch: number) {
    if (!blob.size) {
      this.emit("error", "没有录到声音，请重试。");
      return;
    }
    this.emit("transcribing");
    const controller = new AbortController();
    this.abort = controller;
    try {
      const text = await this.deps.transcribe(blob, controller.signal);
      if (this.disposed || epoch !== this.epoch) return;
      if (!text.trim()) throw Error("没有听清，请重录或继续打字。");
      this.deps.onTranscript(text.trim());
      this.emit("idle", "已转成文字，可以修改后提交。");
    } catch (e) {
      if (this.disposed || epoch !== this.epoch) return;
      this.emit(
        "error",
        e instanceof Error ? e.message : "转写未完成，请重试或继续打字。",
      );
    } finally {
      if (this.abort === controller) this.abort = null;
    }
  }
  cancel() {
    this.epoch++;
    this.pendingBlob = null;
    this.sendRequested = false;
    this.abort?.abort();
    this.abort = null;
    const recorder = this.recorder;
    this.recorder = null;
    this.release();
    try {
      recorder?.stop();
    } catch {}
    this.emit("idle");
  }
  dispose() {
    this.disposed = true;
    this.cancel();
  }
}
