"use client";
import { useState } from "react";
import type { PublicSession } from "../../src/domain/general";
import {
  cashAtMaturity,
  discountId,
  maturityId,
  presentValue,
} from "../../src/domains/finance/foundation-practice";
import SourceDisclosure from "./SourceDisclosure";
import type { Run } from "./types";

export default function FoundationPractice({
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
  const [alternate, setAlternate] = useState(s.alternateCondition);
  const [revealed, setRevealed] = useState(Boolean(s.roundWork?.checked));
  const [compared, setCompared] = useState(Boolean(s.roundWork?.compared));
  const [note, setNote] = useState(s.judgmentHistory.at(-1)?.text || "");
  const task = s.guide!.practice;
  const cash = s.nodeId === maturityId;
  const single = s.nodeId === discountId;
  const rate = alternate ? 2 : 4;
  const years = alternate ? 3 : 2;
  const gap = cashAtMaturity(alternate);
  const change = (years: number) =>
    (
      (presentValue(100, rate, years) / presentValue(100, 3, years) - 1) *
      100
    ).toFixed(2) + "%";
  const result = cash
    ? `周五还款后${gap < 0 ? "缺口" : "剩余"} ${Math.abs(gap)} 万元`
    : single
      ? `未来的 100 元今天值 ${presentValue(100, 3, years).toFixed(2)} 元`
      : `一年期 ${change(1)}　五年期 ${change(5)}`;
  const condition = cash
    ? "客户周三到账"
    : single
      ? "推迟到第三年收款"
      : "收益率从 3% 降至 2%";
  return (
    <section className="foundation-work">
      <article className="panel decision-paper">
        <h2>{task.title}</h2>
        <p>{task.context}</p>
        <p className="case-material">{task.material}</p>
        <h3>{task.question}</h3>
        <label>
          写下你的判断
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="我会先看……因为……"
          />
        </label>
        <div className="row">
          <button
            type="button"
            className="secondary"
            onClick={() => setRevealed(true)}
          >
            核对推演结果
          </button>
          <label>
            <input
              type="checkbox"
              checked={alternate}
              onChange={(e) => {
                setAlternate(e.target.checked);
                if (revealed) setCompared(true);
              }}
            />{" "}
            {condition}
          </label>
        </div>
        {revealed && !compared && (
          <p>切换上面的条件，对照两次结果后保存判断。</p>
        )}
        {revealed && (
          <div className="cash-result" aria-live="polite">
            <strong>{result}</strong>
            <p>
              {cash
                ? `30 − 10 ${alternate ? "+ 60 " : ""}− 50 = ${gap}（万元）。`
                : single
                  ? `100 ÷ 1.03 的 ${years} 次方。当前报价为 95 元。`
                  : `按年折现，每笔价格等于 100 ÷（1 + 年有效收益率）的剩余年数次方。`}
            </p>
            <p>{s.guide!.explanation}</p>
          </div>
        )}
        <div className="row">
          <button
            disabled={busy || !note.trim()}
            onClick={() =>
              void run("record_judgment", s.id, {
                text: note,
                alternateCondition: alternate,
                checked: revealed,
                compared,
                stageLabel: alternate ? condition : "初始条件",
              })
            }
          >
            保存我的判断
          </button>
          <button
            className="text-button"
            disabled={busy}
            onClick={async () => {
              if (
                note.trim() &&
                (await run("record_judgment", s.id, {
                  text: note,
                  checked: revealed,
                  compared,
                  alternateCondition: alternate,
                  stageLabel: alternate ? condition : "初始条件",
                })) === false
              )
                return;
              onFinish?.();
            }}
          >
            先到这里
          </button>
        </div>
        {s.sources && (
          <details>
            <summary>核对依据</summary>
            <SourceDisclosure sources={s.sources} />
          </details>
        )}
      </article>
    </section>
  );
}
