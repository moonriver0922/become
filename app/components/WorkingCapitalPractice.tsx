"use client";
import { useState } from "react";
import type { PublicSession } from "../../src/domain/general";
import { operatingCash } from "../../src/domain/continuous-exploration";
import type { Run } from "./types";
import HighlightedText from "./HighlightedText";
import { ContinueLearning } from "./ExplorationPath";
import SourceDisclosure from "./SourceDisclosure";

export default function WorkingCapitalPractice({
  session: s,
  run,
  busy,
  onFinish,
}: {
  session: PublicSession;
  run: Run;
  busy: boolean;
  onFinish?: () => void;
}) {
  const [receivables, setReceivables] = useState(
    s.workingCapitalInputs?.receivables ?? 20,
  );
  const [inventory, setInventory] = useState(
    s.workingCapitalInputs?.inventory ?? 10,
  );
  const [prediction, setPrediction] = useState("");
  const [revealed, reveal] = useState(Boolean(s.workingCapitalInputs));
  const [judgment, setJudgment] = useState(
    s.judgmentHistory.at(-1)?.text || "",
  );
  const cash = operatingCash(40, receivables, inventory);
  const inputs = { receivables, inventory };
  const save = () =>
    run("record_judgment", s.id, {
      text: judgment,
      stageLabel: "季度现金调节",
      workingCapitalInputs: inputs,
    });
  async function stop() {
    if (judgment.trim() && (await save()) === false) return;
    onFinish?.();
  }
  async function challenge() {
    if (judgment.trim() && (await save()) === false) return;
    await run(s.error ? "fallback_transfer" : "transfer", s.id);
  }
  return (
    <>
      <section className="panel capital-lab">
        <h2>这季赚了 40 万，多少变成了经营现金？</h2>
        <p>
          一份批发商的季度账本。下表是简化教学数据，单位为万元，其余经营项目和非现金调整均为零。
        </p>
        <table>
          <caption>本季度变动</caption>
          <tbody>
            <tr>
              <th>净利润</th>
              <td>40</td>
            </tr>
            {(
              [
                ["应收账款", receivables, setReceivables],
                ["存货", inventory, setInventory],
              ] as const
            ).map(([term, value, set]) => (
              <tr key={term}>
                <th>
                  <HighlightedText text={term} />
                  净增加
                </th>
                <td>
                  <input
                    aria-label={term + "变动"}
                    type="range"
                    min={-30}
                    max={60}
                    step={5}
                    value={value}
                    onChange={(e) => set(Number(e.target.value))}
                  />
                  <output>{value}</output>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {revealed ? (
          <p className="cash-result">
            本期经营现金流 <strong>{cash} 万元</strong>
            <small>
              40 − ({receivables}) − ({inventory})
            </small>
          </p>
        ) : (
          <div className="actions">
            <label>
              你预计有多少万元？
              <input
                type="number"
                inputMode="decimal"
                value={prediction}
                onChange={(e) => setPrediction(e.target.value)}
              />
            </label>
            <button
              className="secondary"
              disabled={!prediction.trim()}
              onClick={() => reveal(true)}
            >
              核对我的预测
            </button>
          </div>
        )}
        <label>
          哪一项让现金与利润错开了？
          <textarea
            value={judgment}
            maxLength={4000}
            onChange={(e) => setJudgment(e.target.value)}
            placeholder="试着让存货从增加变成减少，再解释你的判断。"
          />
        </label>
        <div className="actions">
          <button
            disabled={busy || !judgment.trim()}
            onClick={() => void save()}
          >
            保存这一版判断
          </button>
          {s.judgmentHistory.length > 0 && (
            <button
              className="secondary"
              disabled={busy}
              onClick={() => void challenge()}
            >
              {s.error ? "用内置新情境检验" : "用新情境独立检验"}
            </button>
          )}
        </div>
        {onFinish && (
          <button
            className="text-button"
            disabled={busy}
            onClick={() => void stop()}
          >
            先到这里，返回探索
          </button>
        )}
        {s.error && <p role="status">{s.error}</p>}
        <SourceDisclosure sources={s.sources} />
      </section>
      <ContinueLearning
        session={s}
        judgment={judgment}
        inputs={inputs}
        run={run}
        busy={busy}
      />
    </>
  );
}
