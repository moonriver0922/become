import test from "node:test";
import assert from "node:assert/strict";
import {
  VoiceRecorder,
  type RecordingPort,
} from "../src/client/voice-recorder";
import { transcribeRequest } from "../src/server/transcription";
import { Store } from "../src/server/store";
function deferred<T>() {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}
function harness(
  getStream?: () => Promise<{ getTracks: () => { stop: () => void }[] }>,
) {
  let stopped = 0,
    chunk: (b: Blob) => void = () => {},
    finished: () => void = () => {},
    failed: () => void = () => {};
  const texts: string[] = [],
    states: string[] = [];
  const port: RecordingPort = {
    mimeType: "audio/webm",
    onChunk: (f) => (chunk = f),
    onStop: (f) => (finished = f),
    onError: (f) => (failed = f),
    start: () => {},
    stop: () => finished(),
  };
  const pending = deferred<string>();
  let uploads = 0;
  const controller = new VoiceRecorder({
    getStream:
      getStream ||
      (async () => ({ getTracks: () => [{ stop: () => stopped++ }] })),
    createRecorder: () => port,
    transcribe: async () => {
      uploads++;
      return pending.promise;
    },
    onTranscript: (t) => texts.push(t),
    onState: (s) => states.push(s),
    setTimer: () => 0,
    clearTimer: () => {},
  });
  return {
    controller,
    texts,
    states,
    pending,
    chunk: (b: Blob) => chunk(b),
    get stopped() {
      return stopped;
    },
    get uploads() {
      return uploads;
    },
    failed: () => failed(),
  };
}
test("voice only starts on explicit action, stops all tracks and appends transcription once", async () => {
  const h = harness();
  assert.equal(h.uploads, 0);
  assert.deepEqual(h.states, []);
  await h.controller.start();
  h.chunk(new Blob(["voice"]));
  h.controller.stop();
  assert.equal(h.stopped, 1);
  h.pending.resolve("这是我的口述思路");
  await new Promise(setImmediate);
  assert.deepEqual(h.texts, ["这是我的口述思路"]);
  h.controller.dispose();
});
test("cancelled permission grants and cancelled in-flight transcripts cannot record or append later", async () => {
  let stopped = 0;
  const grant = deferred<{ getTracks: () => { stop: () => void }[] }>();
  const h = harness(() => grant.promise);
  const start = h.controller.start();
  h.controller.cancel();
  grant.resolve({ getTracks: () => [{ stop: () => stopped++ }] });
  await start;
  assert.equal(stopped, 1);
  assert.equal(h.uploads, 0);
  const second = harness();
  await second.controller.start();
  second.chunk(new Blob(["voice"]));
  second.controller.stop();
  second.controller.cancel();
  second.pending.resolve("LATE");
  await new Promise(setImmediate);
  assert.deepEqual(second.texts, []);
});
test("permission denial is recoverable and unmount releases the microphone without upload", async () => {
  const denied = harness(async () => {
    throw new DOMException("denied", "NotAllowedError");
  });
  await denied.controller.start();
  assert.equal(denied.states.at(-1), "error");
  const h = harness();
  await h.controller.start();
  h.chunk(new Blob(["voice"]));
  h.controller.dispose();
  assert.equal(h.stopped, 1);
  assert.equal(h.uploads, 0);
});
const audio = new Uint8Array(180);
audio.set([0x1a, 0x45, 0xdf, 0xa3]);
function request(body: Uint8Array = audio, origin = "http://127.0.0.1:3001") {
  return new Request("http://127.0.0.1:3001/api/transcribe", {
    method: "POST",
    headers: { origin, "content-type": "audio/webm" },
    body: body as unknown as BodyInit,
  });
}
test("transcription enforces local source, audio bounds and shared quota before provider use", async () => {
  const s = new Store(":memory:");
  let calls = 0;
  const fake = async () => {
    calls++;
    return "我先算总收入，再减去总支出。";
  };
  try {
    const result = await transcribeRequest(
      request(),
      s,
      { OPENAI_API_KEY: "test", MODEL_DAILY_CALL_LIMIT: "500" },
      fake,
    );
    assert.equal(result.text, "我先算总收入，再减去总支出。");
    assert.equal(s.usageCount("local"), 1);
    await assert.rejects(
      transcribeRequest(
        request(audio, "https://evil.example"),
        s,
        { OPENAI_API_KEY: "test" },
        fake,
      ),
    );
    await assert.rejects(
      transcribeRequest(
        request(new Uint8Array(6 * 1024 * 1024 + 1)),
        s,
        { OPENAI_API_KEY: "test" },
        fake,
      ),
    );
    await assert.rejects(
      transcribeRequest(
        request(new Uint8Array(180)),
        s,
        { OPENAI_API_KEY: "test" },
        fake,
      ),
    );
    assert.equal(calls, 1);
  } finally {
    s.close();
  }
});
test("transcription errors do not leak provider payloads, consume only one call and never create learning evidence", async () => {
  const s = new Store(":memory:");
  try {
    await assert.rejects(
      transcribeRequest(request(), s, { OPENAI_API_KEY: "test" }, async () => {
        throw Error("PRIVATE_PROVIDER_PAYLOAD");
      }),
      (e) => e instanceof Error && !e.message.includes("PRIVATE_PROVIDER"),
    );
    assert.equal(s.usageCount("local"), 1);
    assert.equal(s.snapshot("local").evidence.length, 0);
    const capped = new Store(":memory:");
    try {
      capped.reserveCall("local", 1);
      await assert.rejects(
        transcribeRequest(
          request(),
          capped,
          { OPENAI_API_KEY: "test", MODEL_DAILY_CALL_LIMIT: "1" },
          async () => {
            throw Error("should not call");
          },
        ),
      );
      assert.equal(capped.usageCount("local"), 1);
    } finally {
      capped.close();
    }
  } finally {
    s.close();
  }
});

test("a late stop event from a cancelled recording cannot stop a newer microphone stream", async () => {
  let stopped = 0;
  const stopCallbacks: (() => void)[] = [];
  const port: RecordingPort = {
    mimeType: "audio/webm",
    onChunk: () => {},
    onStop: (fn) => {
      stopCallbacks.push(fn);
    },
    onError: () => {},
    start: () => {},
    stop: () => {},
  };
  const recorder = new VoiceRecorder({
    getStream: async () => ({ getTracks: () => [{ stop: () => stopped++ }] }),
    createRecorder: () => port,
    transcribe: async () => "",
    onTranscript: () => {},
    onState: () => {},
    setTimer: () => 0,
    clearTimer: () => {},
  });
  await recorder.start();
  const oldStop = stopCallbacks[0];
  recorder.cancel();
  await recorder.start();
  oldStop();
  assert.equal(stopped, 1);
  recorder.dispose();
  assert.equal(stopped, 2);
});

test("review: unexpected device stop never uploads until explicit confirmation", async () => {
  let finish = () => {};
  let uploads = 0;
  const port: RecordingPort = {
    mimeType: "audio/webm",
    onChunk: (fn) => {
      port.start = () => fn(new Blob(["voice"]));
    },
    onStop: (fn) => (finish = fn),
    onError: () => {},
    start: () => {},
    stop: () => finish(),
  };
  const recorder = new VoiceRecorder({
    getStream: async () => ({ getTracks: () => [{ stop: () => {} }] }),
    createRecorder: () => port,
    transcribe: async () => {
      uploads++;
      return "口述";
    },
    onTranscript: () => {},
    onState: () => {},
    setTimer: () => 0,
    clearTimer: () => {},
  });
  await recorder.start();
  finish();
  assert.equal(uploads, 0);
  recorder.send();
  await new Promise(setImmediate);
  assert.equal(uploads, 1);
  recorder.dispose();
});

test("review: elapsed recording limit stops the microphone but waits for explicit send", async () => {
  let expire = () => {},
    finish = () => {},
    uploads = 0;
  const states: string[] = [];
  const port: RecordingPort = {
    mimeType: "audio/webm",
    onChunk: (fn) => {
      port.start = () => fn(new Blob(["voice"]));
    },
    onStop: (fn) => (finish = fn),
    onError: () => {},
    start: () => {},
    stop: () => finish(),
  };
  const r = new VoiceRecorder({
    getStream: async () => ({ getTracks: () => [{ stop: () => {} }] }),
    createRecorder: () => port,
    transcribe: async () => {
      uploads++;
      return "文字";
    },
    onTranscript: () => {},
    onState: (s) => states.push(s),
    setTimer: (fn) => {
      expire = fn;
      return 0;
    },
    clearTimer: () => {},
  });
  await r.start();
  expire();
  assert.equal(uploads, 0);
  assert.equal(states.at(-1), "recorded");
  r.send();
  await new Promise(setImmediate);
  assert.equal(uploads, 1);
  r.dispose();
});
test("review: recorded audio has explicit send and discard controls", async () => {
  const { RecordedAudioActions } = await import("../app/components/VoiceInput");
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const html = renderToStaticMarkup(
    createElement(RecordedAudioActions, {
      onSend: () => {},
      onDiscard: () => {},
    }),
  );
  assert.match(html, /发送转写/);
  assert.match(html, /丢弃/);
});
test("review: quota exhaustion returns an explicit non-retryable quota message before transcription", async () => {
  const store = new Store(":memory:");
  try {
    store.reserveCall("local", 1);
    await assert.rejects(
      transcribeRequest(
        request(),
        store,
        { OPENAI_API_KEY: "test", MODEL_DAILY_CALL_LIMIT: "1" },
        async () => {
          throw Error("provider must not run");
        },
      ),
      (e) =>
        e instanceof Error &&
        /上限/.test(e.message) &&
        (e as { status?: number }).status === 429,
    );
  } finally {
    store.close();
  }
});
