"use client";
import { useState } from "react";
import type { PublicSession } from "../../src/domain/general";
import type { Run } from "./types";
import SourceDisclosure from "./SourceDisclosure";
export default function ChainPractice({
  s,
  run,
  busy,
  onFinish,
}: {
  s: PublicSession;
  run: Run;
  busy: boolean;
  onFinish?: () => void;
}) {
  const work = s.roundWork!,
    c = work.case!;
  const [note, setNote] = useState(s.draft || "");
  async function saveAndLeave() {
    if (
      !work.compared &&
      note !== s.draft &&
      (await run("draft", s.id, {
        stage: "practice",
        practiceId: s.practiceId,
        afterTurnId: s.turns.at(-1)?.id || null,
        text: note,
      })) === false
    )
      return;
    onFinish?.();
  }
  return (
    <article className="panel decision-paper chain-practice">
      <h2>{c.title}</h2>
      <p>{c.situation}</p>
      <fieldset disabled={busy || work.choice !== undefined}>
        <legend>{c.question}</legend>
        <div className="actions">
          {c.choices.map((x, i) => (
            <button
              key={x}
              className="secondary"
              aria-pressed={work.choice === i}
              onClick={() =>
                void run("case_check", s.id, {
                  practiceId: s.practiceId,
                  choice: i,
                })
              }
            >
              {x}
            </button>
          ))}
        </div>
      </fieldset>
      {work.choice !== undefined && (
        <section aria-live="polite">
          <p>
            <strong>
              {work.choice === c.correct
                ? "账本对上了。"
                : "核对一下两边的流水。"}
            </strong>{" "}
            {c.explanation}
          </p>
          <h3>{c.change}</h3>
          {work.compared ? (
            <p className="cash-result">{c.changedResult}</p>
          ) : (
            <>
              <label>
                条件改变后，你预计哪一个数会变？
                <textarea
                  value={note}
                  maxLength={1200}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
              <button
                disabled={busy || !note.trim()}
                onClick={() =>
                  void run("case_compare", s.id, {
                    practiceId: s.practiceId,
                    text: note,
                  })
                }
              >
                核对改变后的账本
              </button>
            </>
          )}
        </section>
      )}
      {onFinish && (
        <button
          className="text-button"
          disabled={busy}
          onClick={() => void saveAndLeave()}
        >
          保存进度，先到这里
        </button>
      )}
      <details>
        <summary>核对本课依据</summary>
        <SourceDisclosure sources={s.sources} />
      </details>
    </article>
  );
}
