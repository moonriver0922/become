"use client";

import { useEffect, useRef, useState } from "react";
import {
  MAX_FOLLOWUPS_PER_ANSWER,
  type DiscrepancyFollowupTurn,
} from "../../src/domain/lever";
import { IconComment, IconSpark } from "./Icons";
import ThinkingSteps from "./ThinkingSteps";

type Props = {
  turns: DiscrepancyFollowupTurn[];
  busy: boolean;
  error: string;
  angleTag?: string;
  triggerLabel?: string;
  prefillRequest?: { text: string; seq: number } | null;
  onAsk: (question: string) => Promise<void>;
  onOpenThoughtEditor?: (cue?: string | null) => void;
};

const QUICK_PROBES = [
  "举个具体反例看看",
  "这个前提具体卡在哪？",
  "如果条件放宽一点呢？",
];

const FOLLOWUP_STEPS = [
  "回到答主原文核对你的追问",
  "组织克制且有依据的回应",
];

/**
 * Bounded Socratic counter-question box (max 3 turns per answer).
 * Strictly read-only — never injects text into the user's thought editor
 * and never inflates completion evidence.
 */
export default function DiscrepancyFollowupBox({
  turns,
  busy,
  error,
  angleTag,
  triggerLabel,
  prefillRequest = null,
  onAsk,
  onOpenThoughtEditor,
}: Props) {
  const [open, setOpen] = useState(turns.length > 0);
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const remaining = Math.max(0, MAX_FOLLOWUPS_PER_ANSWER - turns.length);

  // D-053 Leap 3: Allow text-selection inquiry pill to open & prefill editable follow-up prompt
  useEffect(() => {
    if (!prefillRequest || !prefillRequest.text.trim()) return;
    setOpen(true);
    setInput(prefillRequest.text.trim().slice(0, 200));
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
    });
  }, [prefillRequest]);

  async function submit(raw: string) {
    const q = raw.trim();
    if (q.length < 2 || busy || remaining <= 0) return;
    try {
      await onAsk(q);
      // Clear input ONLY after server confirms follow-up succeeded (zero text loss on error!)
      setInput("");
    } catch {
      setInput(q);
    }
  }

  if (!open && turns.length === 0) {
    return (
      <div className="js-followup-trigger-row">
        <button
          type="button"
          className="js-text-btn js-followup-open-btn"
          onClick={() => setOpen(true)}
        >
          <IconComment size={13} />
          <span>
            {triggerLabel ||
              `对${angleTag ? `「${angleTag}」` : "这处分歧"}追问一句`}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="js-followup-box" aria-label="追问这处分歧">
      <div className="js-followup-head">
        <span className="js-followup-title">
          <IconSpark size={13} />
          追问这处分歧
        </span>
        <div className="js-row" style={{ gap: 10 }}>
          <span className="js-muted js-num" style={{ fontSize: 12 }}>
            {turns.length}/{MAX_FOLLOWUPS_PER_ANSWER} 轮
          </span>
          {turns.length === 0 && (
            <button
              type="button"
              className="js-text-btn"
              style={{ fontSize: 12.5 }}
              onClick={() => setOpen(false)}
            >
              收起
            </button>
          )}
        </div>
      </div>

      {turns.length > 0 && (
        <div className="js-followup-thread">
          {turns.map((turn) => (
            <div key={turn.id} className="js-followup-turn">
              <div className="js-followup-q">
                <span className="js-followup-role">你追问</span>
                <span>{turn.userQuestion}</span>
              </div>
              <div className="js-followup-a">
                <p>{turn.aiReply}</p>
                {turn.groundedExcerpt && (
                  <blockquote className="js-followup-quote">
                    原回答依据：“{turn.groundedExcerpt}”
                  </blockquote>
                )}
                {turn.reflectionQuestion && (
                  <div className="js-followup-reflect">
                    <span>{turn.reflectionQuestion}</span>
                    {onOpenThoughtEditor && (
                      <button
                        type="button"
                        className="js-text-btn"
                        style={{ fontSize: 12.5, flexShrink: 0 }}
                        onClick={() =>
                          onOpenThoughtEditor(turn.reflectionQuestion)
                        }
                      >
                        去修订想法
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {remaining > 0 ? (
        <form
          className="js-followup-form"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(input);
          }}
        >
          {turns.length === 0 && (
            <div className="js-followup-probes">
              {QUICK_PROBES.map((probe) => (
                <button
                  key={probe}
                  type="button"
                  className="js-probe-chip"
                  disabled={busy}
                  onClick={() => void submit(probe)}
                >
                  {probe}
                </button>
              ))}
            </div>
          )}
          <div className="js-followup-input-row">
            <input
              ref={inputRef}
              type="text"
              className="js-input js-followup-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="有疑问或反例？追问一句（不替你代写）……"
              maxLength={200}
              disabled={busy}
            />
            <button
              type="submit"
              className="js-btn js-btn-soft js-followup-send"
              disabled={busy || input.trim().length < 2}
            >
              {busy ? "思考中…" : "追问"}
            </button>
          </div>
          {busy && (
            <ThinkingSteps
              steps={FOLLOWUP_STEPS}
              avatarSrc="/kanshan/laptop.gif"
              avatarAlt="正在核对你的追问"
              compact
            />
          )}
          {error && <p className="js-error">{error}</p>}
        </form>
      ) : (
        <div className="js-row" style={{ justifyContent: "space-between", gap: 8 }}>
          <p className="js-muted" style={{ fontSize: 12.5, margin: 0 }}>
            已追问完 3 轮，不妨在「我的想法」里用自己的话消化成新的判断。
          </p>
          {onOpenThoughtEditor && (
            <button
              type="button"
              className="js-text-btn"
              style={{ fontSize: 12.5, flexShrink: 0 }}
              onClick={() => onOpenThoughtEditor(null)}
            >
              去修订想法
            </button>
          )}
        </div>
      )}
    </div>
  );
}
