"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { PublicSession } from "../../src/domain/general";
import {
  composeAnswer,
  parseAnswer,
  restoreDraft,
  readDraftCache,
  hasNumericalMaterial,
  type TaskTable,
  calculate,
  type AnswerField,
} from "../../src/domain/task-presentation";
import type { Run } from "./types";
import VoiceInput from "./VoiceInput";
export default function Answer({
  session,
  run,
  action,
  label,
  busy,
  input = {},
  task,
}: {
  session: PublicSession;
  run: Run;
  action: string;
  label: string;
  busy: boolean;
  input?: Record<string, unknown>;
  task?: {
    answerFields?: AnswerField[];
    material?: string;
    tables?: TaskTable[];
  };
}) {
  const fields = useMemo(() => task?.answerFields || [], [task?.answerFields]);
  const draftKey = [
    "become-draft",
    session.id,
    session.stage,
    session.practiceId,
    session.task?.id,
    session.turns.length,
  ].join(":");
  const [draft, setDraft] = useState(() =>
      restoreDraft(fields, session.draftState, session.draft),
    ),
    [voiceBusy, setVoiceBusy] = useState(false);
  const latest = useRef(draft);
  latest.current = draft;
  const original = composeAnswer(fields, draft.values, draft.reasoning);
  const draftSignature = JSON.stringify(draft);
  const [expression, setExpression] = useState(""),
    [result, setResult] = useState("");
  useEffect(() => {
    let cached: string | null = null;
    try {
      cached = sessionStorage.getItem(draftKey);
    } catch {}
    const restored = readDraftCache(
      fields,
      cached,
      restoreDraft(fields, session.draftState, session.draft),
    );
    latest.current = restored;
    setDraft(restored);
  }, [draftKey]);
  useEffect(() => {
    if (
      original === session.draft &&
      draftSignature ===
        JSON.stringify(session.draftState || parseAnswer(fields, session.draft))
    )
      return;
    const timer = setTimeout(
      () =>
        void run("draft", session.id, {
          text: original,
          draftState: draft,
          afterTurnId: session.turns.at(-1)?.id ?? null,
          stage: session.stage,
          taskId: session.task?.id,
          practiceId: session.practiceId,
        }),
      500,
    );
    return () => clearTimeout(timer);
  }, [
    original,
    draftSignature,
    session.id,
    session.stage,
    session.task?.id,
    session.practiceId,
    session.turns.at(-1)?.id,
  ]);
  function edit(next: typeof draft) {
    latest.current = next;
    setDraft(next);
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({ version: 2, ...next }));
    } catch {}
  }
  return (
    <form
      className="answer-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (voiceBusy) return;
        void run(action, session.id, {
          ...input,
          text: original,
          draftState: draft,
          afterTurnId: session.turns.at(-1)?.id ?? null,
          practiceId: session.practiceId,
        });
      }}
    >
      {fields.length > 0 && (
        <div className="answer-fields">
          {fields.map((field) => (
            <label key={field.id}>
              {field.label}
              <div className="unit-input">
                {field.kind === "choice" ? (
                  <select
                    aria-label={field.label}
                    value={draft.values[field.id] || ""}
                    onChange={(e) =>
                      edit({
                        ...latest.current,
                        values: {
                          ...latest.current.values,
                          [field.id]: e.target.value,
                        },
                      })
                    }
                  >
                    <option value="">请选择</option>
                    {field.options.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    aria-label={field.label}
                    inputMode={field.kind === "number" ? "decimal" : "text"}
                    maxLength={300}
                    value={draft.values[field.id] || ""}
                    onChange={(e) =>
                      edit({
                        ...latest.current,
                        values: {
                          ...latest.current.values,
                          [field.id]: e.target.value,
                        },
                      })
                    }
                  />
                )}{" "}
                {field.unit && <span>{field.unit}</span>}
              </div>
            </label>
          ))}
        </div>
      )}
      {(fields.some((f) => f.kind === "number") ||
        hasNumericalMaterial(task || {})) && (
        <details className="scratchpad">
          <summary>计算草稿</summary>
          <div className="inline">
            <input
              aria-label="计算草稿算式"
              value={expression}
              maxLength={200}
              onChange={(e) => setExpression(e.target.value)}
              placeholder="输入算式，支持括号和四则运算"
            />
            <button
              type="button"
              className="secondary"
              onClick={() => {
                try {
                  setResult(String(calculate(expression)));
                } catch (e) {
                  setResult(e instanceof Error ? e.message : "请检查算式。");
                }
              }}
            >
              计算
            </button>
          </div>
          {result && (
            <output className="calculation-result" aria-live="polite">
              {result}
            </output>
          )}
        </details>
      )}
      <label className={fields.length ? "" : "sr-only"} htmlFor="answer">
        {fields.length ? "说说你的判断" : "你的想法"}
      </label>
      <textarea
        id="answer"
        aria-label="你的想法"
        value={draft.reasoning}
        maxLength={16000}
        onChange={(e) => edit({ ...latest.current, reasoning: e.target.value })}
        placeholder={
          fields.length
            ? "可以解释思路，也可以直接口述。"
            : "写下你的思路；不确定也可以直说。"
        }
        rows={fields.length ? 3 : 5}
      />
      <VoiceInput
        disabled={busy}
        onActiveChange={setVoiceBusy}
        onText={(text) => {
          const previous = latest.current;
          const reasoning = [previous.reasoning.trimEnd(), text]
            .filter(Boolean)
            .join("\n");
          if (composeAnswer(fields, previous.values, reasoning).length > 16000)
            return false;
          edit({ ...previous, reasoning });
          return true;
        }}
      />
      <div className="actions">
        <button
          disabled={
            busy || voiceBusy || !original.trim() || original.length > 16000
          }
        >
          {label}
        </button>
      </div>
    </form>
  );
}
