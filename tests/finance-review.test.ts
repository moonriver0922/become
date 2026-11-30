import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { getFinancePack } from "../src/server/finance-pack";
import {
  LocalKnowledgeRetriever,
  declaredGrounding,
} from "../src/server/retrieval/local";
import { LearningStore } from "../src/server/learning-store";
import { Store } from "../src/server/store";
import { learningAction, type Generator } from "../src/server/learning-app";
import { publicSession, transferReviewSchema } from "../src/domain/general";
import { guide, plan, transfer, review } from "./general-fixtures";
const financePack = getFinancePack();
const retriever = new LocalKnowledgeRetriever(financePack);
const env = { OPENAI_API_KEY: "fixture", OPENAI_MODEL: "fixture" };
const stamp = {
  model: "fixture",
  effort: "auto",
  promptVersion: "fixture",
  at: 1000,
};
test("review: EPS and low-multiple caution cannot replace the required P/E formula source", () => {
  const result = retriever.retrieve("FIN-PE");
  assert.equal(result.status, "ready");
  if (result.status !== "ready") return;
  assert.throws(() => declaredGrounding(result.snapshot, ["P-EPS", "P-LIMIT"]));
  assert.equal(
    retriever.retrieve("FIN-PE", "weighted average deterioration").status,
    "insufficient",
  );
});
test("review: changed stored text, source version and node rubric cannot pass a source declaration", () => {
  const result = retriever.retrieve("FIN-PROFIT");
  assert.equal(result.status, "ready");
  if (result.status !== "ready") return;
  for (const change of [
    (g: any) => (g.resources[0].text += " altered"),
    (g: any) => (g.resources[0].source.version = "forged-version"),
    (g: any) => (g.node.rubric.criteria[0].description = "forged-standard"),
  ]) {
    const g = structuredClone(result.snapshot);
    change(g);
    assert.throws(() => declaredGrounding(g, ["P-PROFIT", "P-CASH"]));
  }
});
test("review: broken current pack isolates unavailable curriculum and preserves free exploration", () => {
  const child = spawnSync(
    process.execPath,
    [
      "--import",
      "tsx",
      "-e",
      `
    const raw=require('./src/domains/finance/pack.json');raw.passages[0].text+='corrupt';
    const {learningAction}=require('./src/server/learning-app');
    const {LearningStore}=require('./src/server/learning-store');const {Store}=require('./src/server/store');
    const d=new LearningStore(':memory:'),u=new Store(':memory:');
    (async()=>{try {
      const r=await learningAction({action:'create',id:null,input:{topic:'摄影'},operationId:'c'},d,u,{});
      console.log(JSON.stringify({topics:r.state.sessions.map(s=>s.topic),curriculum:r.state.curriculum}));
    } finally {d.close();u.close();}})().catch(()=>process.exitCode=1);
  `,
    ],
    { cwd: process.cwd(), encoding: "utf8" },
  );
  assert.equal(child.status, 0, child.stderr);
  const data = JSON.parse(child.stdout.trim());
  assert.deepEqual(data.topics, ["摄影"]);
  assert.deepEqual(data.curriculum, []);
});
test("review: Finance public materials never trust model provenance, including old stored task notes", () => {
  const d = new LearningStore(":memory:");
  try {
    const id = d.command("local", "c", "create", null, {
      nodeId: "FIN-PROFIT",
    }).id;
    const s = d.get("local", id);
    s.stage = "practice";
    s.guide = structuredClone(guide);
    s.guide.practice.resourceNote = "FAKE_PUBLISHER PRIVATE_REFERENCE";
    s.task = {
      id: "task",
      data: {
        ...transfer.task,
        resourceNote: "FAKE_PUBLISHER PRIVATE_REFERENCE",
      },
      review: transferReviewSchema.parse(review),
      model: stamp,
      grounding: s.grounding,
    };
    assert.equal(
      JSON.stringify(publicSession(s)).includes("FAKE_PUBLISHER"),
      false,
    );
    assert.equal(
      JSON.stringify(publicSession(s)).includes("PRIVATE_REFERENCE"),
      false,
    );
    s.attempts = [
      {
        id: "a",
        text: "answer",
        task: s.task!,
        assisted: false,
        createdAt: 1,
        rubricVersion: "r",
        assessment: null,
        evaluatedBy: null,
        revision: "",
        contribution: { text: "", copiedAt: null },
        error: null,
      },
    ];
    s.stage = "submitted";
    assert.equal(
      JSON.stringify(publicSession(s)).includes("FAKE_PUBLISHER"),
      false,
    );
  } finally {
    d.close();
  }
});
test("review: corrupted stored grounding is rejected before provider spend or evidence", async () => {
  const { DatabaseSync } = await import("node:sqlite");
  const { mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const root = mkdtempSync(join(tmpdir(), "become-corrupt-")),
    path = join(root, "db.sqlite");
  const d = new LearningStore(path),
    u = new Store(":memory:");
  try {
    const id = d.command("local", "c", "create", null, {
      nodeId: "FIN-PROFIT",
    }).id;
    const s = d.get("local", id);
    s.grounding!.resources[0].text += "CORRUPTED";
    const sql = new DatabaseSync(path);
    sql
      .prepare("UPDATE learning_sessions SET payload=? WHERE id=?")
      .run(JSON.stringify(s), id);
    sql.close();
    let calls = 0;
    const gen: Generator = async () => {
      calls++;
      return { value: plan, stamp };
    };
    const r = await learningAction(
      { action: "plan", id, input: {}, operationId: "p" },
      d,
      u,
      env,
      gen,
    );
    assert.equal(calls, 0);
    assert.equal(u.usageCount("local"), 0);
    assert.equal(d.get("local", id).stage, "planning");
    assert.match(r.message!, /资料|来源/);
  } finally {
    d.close();
    u.close();
    rmSync(root, { recursive: true, force: true });
  }
});
test("review: altered frozen assessment source or task never spends a call or grants evidence", async () => {
  const { DatabaseSync } = await import("node:sqlite");
  const { mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  for (const target of ["source", "task", "missing"]) {
    const root = mkdtempSync(join(tmpdir(), "become-original-")),
      path = join(root, "db.sqlite");
    const d = new LearningStore(path),
      u = new Store(":memory:");
    try {
      const id = d.command("local", "c", "create", null, {
        nodeId: "FIN-PROFIT",
      }).id;
      const commit = (op: any, payload: any) => {
        const l = d.begin("local", id, op, crypto.randomUUID(), {});
        d.commit("local", id, l.token!, payload, stamp);
      };
      commit("plan", { plan });
      d.command("local", "diag", "diagnose", id, { text: "start" });
      commit("guide", { guide, sourceIds: ["P-PROFIT", "P-CASH"] });
      d.command("local", "practice", "practice", id, {
        text: "try",
        practiceId: d.get("local", id).practiceId,
      });
      commit("transfer", {
        transfer,
        review,
        sourceIds: ["P-PROFIT", "P-CASH"],
      });
      const s = d.get("local", id);
      d.command("local", "submit", "submit", id, {
        taskId: s.task!.id,
        text: "answer",
      });
      const changed = d.get("local", id);
      if (target === "source")
        changed.attempts[0].task.grounding!.resources[0].source.version =
          "corrupt";
      else if (target === "task")
        changed.attempts[0].task.data.reference = "CORRUPTED_REFERENCE";
      else {
        delete changed.attempts[0].task.grounding;
        delete changed.attempts[0].task.integrityHash;
      }
      const sql = new DatabaseSync(path);
      sql
        .prepare("UPDATE learning_sessions SET payload=? WHERE id=?")
        .run(JSON.stringify(changed), id);
      sql.close();
      let calls = 0;
      const gen: Generator = async () => {
        calls++;
        return {
          stamp,
          value: {
            criteria: changed.attempts[0].task.data.criteria.map((c) => ({
              id: c.id,
              status: "met",
              quote: "answer",
              feedback: "supported",
            })),
            expression: "clear",
            nextAction: "next",
          },
        };
      };
      await learningAction(
        {
          action: "evaluate",
          id,
          input: { attemptId: changed.attempts[0].id },
          operationId: "eval",
        },
        d,
        u,
        env,
        gen,
      );
      assert.equal(calls, 0, target);
      assert.equal(u.usageCount("local"), 0);
      assert.equal(d.get("local", id).evidence.length, 0);
    } finally {
      d.close();
      u.close();
      rmSync(root, { recursive: true, force: true });
    }
  }
});
test("review: new committed Finance material provenance is server-owned for practice and transfer", () => {
  const d = new LearningStore(":memory:");
  try {
    const id = d.command("local", "c", "create", null, {
      nodeId: "FIN-PROFIT",
    }).id;
    const commit = (op: any, payload: any) => {
      const l = d.begin("local", id, op, crypto.randomUUID(), {});
      d.commit("local", id, l.token!, payload, stamp);
    };
    commit("plan", { plan });
    d.command("local", "diag", "diagnose", id, { text: "start" });
    const changed = structuredClone(guide);
    changed.practice.resourceNote = "FAKE_PUBLISHER";
    commit("guide", { guide: changed, sourceIds: ["P-PROFIT", "P-CASH"] });
    assert.equal(
      d
        .get("local", id)
        .guide!.practice.resourceNote.includes("FAKE_PUBLISHER"),
      false,
    );
    d.command("local", "practice", "practice", id, {
      text: "try",
      practiceId: d.get("local", id).practiceId,
    });
    const t = structuredClone(transfer);
    t.task.resourceNote = "FAKE_PUBLISHER";
    commit("transfer", {
      transfer: t,
      review,
      sourceIds: ["P-PROFIT", "P-CASH"],
    });
    assert.equal(
      d.get("local", id).task!.data.resourceNote.includes("FAKE_PUBLISHER"),
      false,
    );
  } finally {
    d.close();
  }
});
test("review: a cold process can evaluate a valid old original while the current pack is invalid", async () => {
  const { mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const root = mkdtempSync(join(tmpdir(), "become-old-corpus-")),
    path = join(root, "db.sqlite");
  const d = new LearningStore(path);
  try {
    const id = d.command("local", "c", "create", null, {
      nodeId: "FIN-PROFIT",
    }).id;
    const commit = (op: any, payload: any) => {
      const l = d.begin("local", id, op, crypto.randomUUID(), {});
      d.commit("local", id, l.token!, payload, stamp);
    };
    commit("plan", { plan });
    d.command("local", "diag", "diagnose", id, { text: "start" });
    commit("guide", { guide, sourceIds: ["P-PROFIT", "P-CASH"] });
    d.command("local", "practice", "practice", id, {
      text: "try",
      practiceId: d.get("local", id).practiceId,
    });
    commit("transfer", { transfer, review, sourceIds: ["P-PROFIT", "P-CASH"] });
    d.command("local", "submit", "submit", id, {
      taskId: d.get("local", id).task!.id,
      text: "answer",
    });
    d.close();
    const child = spawnSync(
      process.execPath,
      [
        "--import",
        "tsx",
        "-e",
        `
      const raw=require('./src/domains/finance/pack.json');raw.passages[0].text+='corrupt-current';
      const {LearningStore}=require('./src/server/learning-store');const {Store}=require('./src/server/store');const {learningAction}=require('./src/server/learning-app');
      const d=new LearningStore(process.argv[1]),u=new Store(':memory:');const s=d.list('local')[0];let calls=0,hasOriginalSnapshot=false;
      const gen=async(stage,schema,instruction,envelope)=>{calls++;hasOriginalSnapshot=!!envelope.grounding.snapshotHash&&!JSON.stringify(envelope).includes('corrupt-current');return{stamp:{model:'fixture',effort:'auto',promptVersion:'fixture',at:1},value:{criteria:s.task.data.criteria.map(c=>({id:c.id,status:'met',quote:'answer',feedback:'supported'})),expression:'clear',nextAction:'next'}};};
      (async()=>{try{const r=await learningAction({action:'evaluate',id:s.id,input:{attemptId:s.attempts[0].id},operationId:'eval'},d,u,{OPENAI_API_KEY:'fixture'},gen);console.log(JSON.stringify({calls,hasOriginalSnapshot,curriculum:r.state.curriculum.length,evidence:d.get('local',s.id).evidence.length}));}finally{d.close();u.close();}})().catch(()=>process.exitCode=1);
    `,
        path,
      ],
      { cwd: process.cwd(), encoding: "utf8" },
    );
    assert.equal(child.status, 0, child.stderr);
    assert.deepEqual(JSON.parse(child.stdout.trim()), {
      calls: 1,
      hasOriginalSnapshot: true,
      curriculum: 0,
      evidence: 1,
    });
  } finally {
    try {
      d.close();
    } catch {}
    rmSync(root, { recursive: true, force: true });
  }
});
