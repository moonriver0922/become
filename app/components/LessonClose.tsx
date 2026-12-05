"use client";
import { useState } from "react";
import type { PublicSession } from "../../src/domain/general";
import { hasBackupTransfer } from "../../src/domains/finance/backup-availability";
import { ContinueLearning } from "./ExplorationPath";
import type { Run } from "./types";
export default function LessonClose({
  s,
  run,
  busy,
  exit,
}: {
  s: PublicSession;
  run: Run;
  busy: boolean;
  exit?: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const [needGenerated, setNeedGenerated] = useState(false);
  const card = s.closedRound;
  if (!card)
    return s.closeReady ? (
      <div className="actions">
        <button disabled={busy} onClick={() => void run("close_round", s.id)}>
          完成本轮，看看我的结论
        </button>
      </div>
    ) : null;
  return (
    <article className="panel round-receipt">
      <span className="eyebrow">本轮收尾</span>
      <h2>我的结论卡</h2>
      <p>{card.question}</p>
      {card.judgment && (
        <>
          <h3>我当时的判断</h3>
          <blockquote>{card.judgment}</blockquote>
        </>
      )}
      <p>{card.takeaway}</p>
      {card.result && <p>{card.result}</p>}
      <small>
        {card.evidence === "independent"
          ? "本次有独立检验证据"
          : card.evidence === "assisted"
            ? "本次检验使用过提示"
            : "本次留下了练习判断"}
      </small>
      <div className="actions">
        <button
          disabled={busy}
          onClick={async () => {
            if ((await run("collect_round", s.id)) !== false) exit?.();
          }}
        >
          收下结论卡
        </button>
        <button
          className="secondary"
          disabled={busy}
          onClick={async () => {
            if (s.stage === "complete") {
              if ((await run("new_application", s.id)) !== false)
                await run("transfer", s.id);
            } else if (hasBackupTransfer(s.nodeId) && !needGenerated) {
              if ((await run("fallback_transfer", s.id)) === false)
                setNeedGenerated(true);
            } else await run("transfer", s.id);
          }}
        >
          再做一道
        </button>
        <button
          className="secondary"
          disabled={busy}
          aria-expanded={asking}
          onClick={() => setAsking((v) => !v)}
        >
          继续深入
        </button>
      </div>
      {needGenerated && (
        <p role="status">
          当前资料题已使用或不可用。再选「再做一道」可尝试生成新情境。
        </p>
      )}
      {s.error && <p role="alert">{s.error}</p>}
      {asking && <ContinueLearning session={s} run={run} busy={busy} />}
    </article>
  );
}
