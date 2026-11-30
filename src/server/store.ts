import { ProviderDiagnosticSchema, type ProviderDiagnostic } from "./ai-errors";
import { DatabaseSync } from "node:sqlite";
import { randomUUID, createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { z } from "zod";
import {
  assessments,
  guidedTask,
  sources,
  CONTENT_VERSION,
  RUBRIC_VERSION,
} from "../content/pilot";
import {
  assess,
  freshTask,
  interestPlan,
  matchSources,
  publicTask,
  RETENTION_MS,
  type Answer,
  type Judgment,
} from "../domain/learning";
import {
  AnswerSchema,
  JudgmentSchema,
  CAPABILITY,
  type Session,
  type Attempt,
  type Evidence,
  type Recall,
  type Snapshot,
} from "../domain/contracts";
type Row = Record<string, string | number | null>;
export class Store {
  private db: DatabaseSync;
  constructor(
    path: string,
    private now: () => number = Date.now,
  ) {
    if (path !== ":memory:")
      mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    this.db = new DatabaseSync(path);
    this.db
      .exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
   CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,owner TEXT NOT NULL,payload TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS attempts(id TEXT PRIMARY KEY,session_id TEXT REFERENCES sessions(id) ON DELETE CASCADE,owner TEXT NOT NULL,original TEXT NOT NULL,status TEXT NOT NULL,error TEXT,lease TEXT,lease_until INTEGER);
   CREATE TABLE IF NOT EXISTS evaluations(attempt_id TEXT PRIMARY KEY REFERENCES attempts(id) ON DELETE CASCADE,payload TEXT NOT NULL,model TEXT);
   CREATE TABLE IF NOT EXISTS evidence(id TEXT PRIMARY KEY,session_id TEXT REFERENCES sessions(id) ON DELETE CASCADE,owner TEXT NOT NULL,attempt_id TEXT UNIQUE REFERENCES attempts(id) ON DELETE CASCADE,payload TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS recalls(id TEXT PRIMARY KEY,session_id TEXT REFERENCES sessions(id) ON DELETE CASCADE,owner TEXT NOT NULL,payload TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS exposures(owner TEXT,task_id TEXT,PRIMARY KEY(owner,task_id));
   CREATE TABLE IF NOT EXISTS operations(owner TEXT,id TEXT,hash TEXT,result TEXT,PRIMARY KEY(owner,id));
   CREATE TABLE IF NOT EXISTS usage(owner TEXT,day TEXT,count INTEGER NOT NULL,PRIMARY KEY(owner,day));
   CREATE TABLE IF NOT EXISTS provider_failures(id TEXT PRIMARY KEY,owner TEXT NOT NULL,attempt_id TEXT REFERENCES attempts(id) ON DELETE CASCADE,created_at INTEGER NOT NULL,operation TEXT NOT NULL,payload TEXT NOT NULL);`);
  }
  close() {
    this.db.close();
  }
  private all(sql: string, ...params: (string | number)[]): Row[] {
    return this.db.prepare(sql).all(...params) as Row[];
  }
  private one(sql: string, ...params: (string | number)[]): Row | undefined {
    return this.all(sql, ...params)[0];
  }
  private run(sql: string, ...params: (string | number | null)[]) {
    return this.db.prepare(sql).run(...params);
  }
  private tx<T>(fn: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const value = fn();
      this.db.exec("COMMIT");
      return value;
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
  private session(owner: string, id: string): Session {
    const row = this.one(
      "SELECT payload FROM sessions WHERE owner=? AND id=?",
      owner,
      id,
    );
    if (!row) throw Error("找不到此学习记录。");
    return JSON.parse(row.payload as string);
  }
  private save(owner: string, s: Session) {
    this.run(
      "UPDATE sessions SET payload=? WHERE id=? AND owner=?",
      JSON.stringify(s),
      s.id,
      owner,
    );
  }
  private task(id: string) {
    const t = assessments.find((t) => t.id === id);
    if (!t) throw Error("练习内容不可用。");
    return t;
  }
  private fresh(owner: string) {
    const exposed = this.all(
      "SELECT task_id FROM exposures WHERE owner=?",
      owner,
    ).map((r) => r.task_id as string);
    const t = freshTask(exposed);
    if (!t)
      throw Error(
        "新的独立题目已用完。请保留记录，等待补充新题；重复题不会记为新证据。",
      );
    this.run("INSERT INTO exposures VALUES(?,?)", owner, t.id);
    return t;
  }
  private event(
    owner: string,
    s: Session,
    kind: Evidence["kind"],
    attemptId: string | null,
  ) {
    const e: Evidence = {
      id: randomUUID(),
      sessionId: s.id,
      attemptId,
      kind,
      at: this.now(),
      capability: CAPABILITY,
      rubricVersion: RUBRIC_VERSION,
      contentVersion: CONTENT_VERSION,
    };
    this.run(
      "INSERT INTO evidence VALUES(?,?,?,?,?)",
      e.id,
      s.id,
      owner,
      attemptId,
      JSON.stringify(e),
    );
  }
  command(
    owner: string,
    op: string,
    action: string,
    sessionId: string | null,
    input: unknown,
  ): { id: string; attemptId?: string } {
    z.string().min(1).max(120).parse(op);
    const hash = createHash("sha256")
      .update(JSON.stringify({ action, sessionId, input }))
      .digest("hex");
    return this.tx(() => {
      const previous = this.one(
        "SELECT hash,result FROM operations WHERE owner=? AND id=?",
        owner,
        op,
      );
      if (previous) {
        if (previous.hash !== hash)
          throw Error("同一操作标识对应了不同内容，请刷新后重试。");
        return JSON.parse(previous.result as string);
      }
      let s: Session;
      let result: { id: string; attemptId?: string };
      if (action === "reset") {
        this.run("DELETE FROM sessions WHERE owner=?", owner);
        this.run("DELETE FROM provider_failures WHERE owner=?", owner);
        this.run("DELETE FROM exposures WHERE owner=?", owner);
        this.run("DELETE FROM operations WHERE owner=?", owner);
        result = { id: "reset" };
      } else if (action === "start" || action === "recall") {
        let interest = "股价与市值";
        let recall: Recall | undefined;
        if (action === "start") {
          interest = z
            .object({ interest: z.string().trim().min(1).max(300) })
            .parse(input).interest;
          if (!interestPlan(interest).supported)
            throw Error("首版支持经济学中的股价与市值。请选择这个主题开始。");
        } else {
          const { recallId } = z.object({ recallId: z.string() }).parse(input);
          const row = this.one(
            "SELECT payload FROM recalls WHERE id=? AND owner=?",
            recallId,
            owner,
          );
          if (!row) throw Error("找不到回忆任务。");
          recall = JSON.parse(row.payload as string);
          if (recall!.completedAt !== null || recall!.dueAt > this.now())
            throw Error("尚未到真实回忆时间，或这次回忆已完成。");
          if (recall!.activeSessionId) {
            result = { id: recall!.activeSessionId };
            this.run(
              "INSERT INTO operations VALUES(?,?,?,?)",
              owner,
              op,
              hash,
              JSON.stringify(result),
            );
            return result;
          }
        }
        s = {
          id: randomUUID(),
          interest,
          stage: recall ? "independent" : "diagnostic",
          createdAt: this.now(),
          diagnosis: "",
          practiced: false,
          guidedHistory: [],
          assisted: false,
          draft: {},
          mode: recall ? "recall" : "practice",
          ...(recall
            ? { recallId: recall.id, taskId: this.fresh(owner).id }
            : {}),
        };
        this.run(
          "INSERT INTO sessions VALUES(?,?,?)",
          s.id,
          owner,
          JSON.stringify(s),
        );
        if (recall) {
          recall.activeSessionId = s.id;
          this.run(
            "UPDATE recalls SET payload=? WHERE id=? AND owner=?",
            JSON.stringify(recall),
            recall.id,
            owner,
          );
        }
        result = { id: s.id };
      } else {
        if (!sessionId) throw Error("缺少学习记录。");
        s = this.session(owner, sessionId);
        result = { id: s.id };
        const requireStage = (...stages: Session["stage"][]) => {
          if (!stages.includes(s.stage))
            throw Error("当前阶段不支持此操作，请刷新记录。");
        };
        const requireTask = () => {
          const data = z.object({ taskId: z.string() }).safeParse(input);
          if (!data.success || data.data.taskId !== s.taskId)
            throw Error("题目已变化，旧页面的内容未提交，请刷新后核对。");
        };
        const requireAttempt = () => {
          const data = z.object({ attemptId: z.string() }).safeParse(input);
          if (!data.success || data.data.attemptId !== s.attemptId)
            throw Error("原始作答已变化，请刷新后核对。");
        };
        if (action === "diagnose") {
          requireStage("diagnostic");
          s.diagnosis = z
            .object({ text: z.string().trim().min(1).max(6000) })
            .parse(input).text;
          s.stage = "guided";
        } else if (action === "guided") {
          requireStage("guided");
          const a = AnswerSchema.parse(
            z.object({ answer: z.unknown() }).parse(input).answer,
          );
          s.guidedAnswer = a;
          s.guidedHistory.push({ answer: a, at: this.now() });
          s.practiced = true;
          if (!this.one("SELECT id FROM evidence WHERE session_id=?", s.id))
            this.event(owner, s, "Guided", null);
        } else if (action === "independent") {
          requireStage("guided");
          if (!s.practiced) throw Error("请先留下你在引导练习中的判断。");
          s.taskId = this.fresh(owner).id;
          s.stage = "independent";
          s.assisted = false;
          s.draft = {};
          s.attemptId = undefined;
        } else if (action === "help") {
          requireStage("independent");
          requireTask();
          s.assisted = true;
          if (s.mode === "recall") s.recallAssisted = true;
          s.assistance ??= [];
          s.assistance.push({
            taskId: s.taskId!,
            at: this.now(),
            type: "requested-help",
          });
          s.stage = "guided";
          s.practiced = false;
          s.guidedAnswer = undefined;
        } else if (action === "draft") {
          requireStage("diagnostic", "guided", "independent");
          if (s.stage === "independent") requireTask();
          const data = z
            .object({
              answer: AnswerSchema.partial().optional(),
              text: z.string().max(6000).optional(),
            })
            .parse(input);
          if (s.stage === "diagnostic") s.diagnosisDraft = data.text ?? "";
          else s.draft = data.answer ?? {};
        } else if (action === "submit") {
          requireStage("independent");
          requireTask();
          const answer = AnswerSchema.parse(
            z.object({ answer: z.unknown() }).parse(input).answer,
          );
          const a = {
            id: randomUUID(),
            sessionId: s.id,
            taskId: s.taskId!,
            answer,
            assisted: s.assisted,
            createdAt: this.now(),
            rubricVersion: RUBRIC_VERSION,
            contentVersion: CONTENT_VERSION,
          };
          this.run(
            "INSERT INTO attempts(id,session_id,owner,original,status) VALUES(?,?,?,?,?)",
            a.id,
            s.id,
            owner,
            JSON.stringify(a),
            "pending",
          );
          s.stage = "submitted";
          s.attemptId = a.id;
          s.draft = answer;
          result.attemptId = a.id;
        } else if (action === "cancel") {
          requireStage("submitted", "completed");
          requireAttempt();
          this.run(
            "UPDATE attempts SET status='pending',lease=NULL,lease_until=NULL,error='评估已取消；原始答案已保存。' WHERE id=? AND owner=? AND status!='done'",
            s.attemptId!,
            owner,
          );
        } else if (action === "retry") {
          requireStage("completed");
          if (s.mode === "recall") s.recallAssisted = true;
          s.stage = "guided";
          s.practiced = false;
          s.guidedAnswer = undefined;
          s.draft = {};
        } else if (action === "revise") {
          requireStage("completed");
          requireAttempt();
          const data = z
            .object({ attemptId: z.string(), text: z.string().max(12000) })
            .parse(input);
          s.revisions ??= {};
          s.revisions[data.attemptId] = data.text;
        } else if (action === "contribute" || action === "export") {
          requireStage("completed");
          requireAttempt();
          const data = z
            .object({
              attemptId: z.string(),
              text: z.string().max(12000),
              sourceId: z.string().optional(),
            })
            .parse(input);
          const row = this.one(
            "SELECT payload FROM evaluations WHERE attempt_id=?",
            data.attemptId,
          );
          const eligible =
            !!row &&
            (
              JSON.parse(
                row.payload as string,
              ) as import("../domain/learning").Assessment
            ).eligible;
          const match = data.sourceId
            ? matchSources(sources, eligible).find(
                (q) => q.id === data.sourceId,
              )
            : undefined;
          if (data.sourceId && !match)
            throw Error("所选原题暂不可用，请选择其他来源或仅保留个人草稿。");
          s.contributions ??= {};
          const previous = s.contributions[data.attemptId];
          s.contributions[data.attemptId] = {
            text: data.text,
            exportedAt: action === "export" ? this.now() : previous?.exportedAt,
            ...(match ? { sourceSnapshot: match } : {}),
            matchReady: match?.ready ?? false,
          };
        } else if (action === "delete") {
          const owned = this.all(
            "SELECT payload FROM sessions WHERE owner=?",
            owner,
          ).map((r) => JSON.parse(r.payload as string) as Session);
          const recalls = this.all(
            "SELECT payload FROM recalls WHERE owner=?",
            owner,
          ).map((r) => JSON.parse(r.payload as string) as Recall);
          const ids = new Set([s.id]);
          let changed = true;
          while (changed) {
            changed = false;
            for (const child of owned) {
              const parent = recalls.find((r) => r.id === child.recallId);
              if (parent && ids.has(parent.sessionId) && !ids.has(child.id)) {
                ids.add(child.id);
                changed = true;
              }
            }
          }
          for (const r of recalls) {
            if (
              r.activeSessionId &&
              ids.has(r.activeSessionId) &&
              !ids.has(r.sessionId)
            ) {
              r.activeSessionId = null;
              r.completedAt = null;
              this.run(
                "UPDATE recalls SET payload=? WHERE id=? AND owner=?",
                JSON.stringify(r),
                r.id,
                owner,
              );
            }
          }
          for (const id of [...ids].reverse())
            this.run("DELETE FROM sessions WHERE id=? AND owner=?", id, owner);
          this.run("DELETE FROM operations WHERE owner=?", owner);
          return { id: s.id };
        } else throw Error("未知操作。");
        this.save(owner, s);
      }
      this.run(
        "INSERT INTO operations VALUES(?,?,?,?)",
        owner,
        op,
        hash,
        JSON.stringify(result),
      );
      return result;
    });
  }
  snapshot(owner: string): Snapshot {
    const sessions = this.all(
      "SELECT payload FROM sessions WHERE owner=? ORDER BY rowid",
      owner,
    )
      .map((r) => JSON.parse(r.payload as string) as Session)
      .map((s) => ({
        ...s,
        task: s.taskId ? publicTask(this.task(s.taskId)) : null,
      }));
    const attempts = this.all(
      "SELECT a.original,a.status,a.error,e.payload AS assessment,e.model FROM attempts a LEFT JOIN evaluations e ON e.attempt_id=a.id WHERE a.owner=? ORDER BY a.rowid",
      owner,
    ).map((r) => ({
      ...JSON.parse(r.original as string),
      status: r.status,
      error: r.error,
      assessment: r.assessment ? JSON.parse(r.assessment as string) : null,
      model: r.model,
    })) as Attempt[];
    const evidence = this.all(
      "SELECT payload FROM evidence WHERE owner=? ORDER BY rowid",
      owner,
    ).map((r) => JSON.parse(r.payload as string)) as Evidence[];
    const recalls = this.all(
      "SELECT payload FROM recalls WHERE owner=? ORDER BY rowid",
      owner,
    ).map((r) => JSON.parse(r.payload as string)) as Recall[];
    const last = attempts.filter((a) => a.assessment).at(-1);
    return {
      sessions,
      attempts,
      evidence,
      recalls,
      needsConsolidation: !!last && last.assessment!.verdict !== "pass",
      usage: Number(
        this.one(
          "SELECT count FROM usage WHERE owner=? AND day=?",
          owner,
          new Date(this.now()).toISOString().slice(0, 10),
        )?.count ?? 0,
      ),
      serverTime: this.now(),
    };
  }
  claim(owner: string, attemptId: string) {
    return this.tx(() => {
      const row = this.one(
        "SELECT * FROM attempts WHERE id=? AND owner=?",
        attemptId,
        owner,
      );
      if (!row) throw Error("找不到原始答案。");
      if (row.status === "done") throw Error("此答案已评估，无需重复调用。");
      if (row.status === "evaluating" && Number(row.lease_until) > this.now())
        throw Error("评估进行中，请稍候或取消。");
      const token = randomUUID();
      this.run(
        "UPDATE attempts SET status='evaluating',error=NULL,lease=?,lease_until=? WHERE id=? AND owner=?",
        token,
        this.now() + 150000,
        attemptId,
        owner,
      );
      return {
        token,
        attempt: JSON.parse(row.original as string) as Attempt,
        task: this.task((JSON.parse(row.original as string) as Attempt).taskId),
      };
    });
  }
  finish(
    owner: string,
    attemptId: string,
    token: string,
    raw: unknown,
    model = "contract-test",
  ) {
    const j = JudgmentSchema.parse(raw) as Judgment;
    return this.tx(() => {
      const row = this.one(
        "SELECT * FROM attempts WHERE id=? AND owner=?",
        attemptId,
        owner,
      );
      if (!row) throw Error("记录已删除。");
      if (row.status === "done") return;
      if (row.lease !== token || row.status !== "evaluating")
        throw Error("此评估已取消或过期。");
      const a = JSON.parse(row.original as string) as Attempt;
      const s = this.session(owner, a.sessionId);
      const result = assess(this.task(a.taskId), a.answer, j, a.assisted);
      this.run(
        "INSERT INTO evaluations VALUES(?,?,?)",
        attemptId,
        JSON.stringify(result),
        model,
      );
      this.run(
        "UPDATE attempts SET status='done',error=NULL,lease=NULL,lease_until=NULL WHERE id=?",
        attemptId,
      );
      s.stage = "completed";
      let recall: Recall | undefined;
      if (s.recallId) {
        const rr = this.one(
          "SELECT payload FROM recalls WHERE id=? AND owner=?",
          s.recallId,
          owner,
        );
        if (rr) {
          const originalRecall = JSON.parse(rr.payload as string) as Recall;
          if (originalRecall.completedAt === null) {
            recall = originalRecall;
            recall.completedAt = this.now();
            this.run(
              "UPDATE recalls SET payload=? WHERE id=?",
              JSON.stringify(recall),
              recall.id,
            );
          }
        }
      }
      if (result.eligible) {
        const retained =
          !!recall && !s.recallAssisted && this.now() >= recall.dueAt;
        this.event(owner, s, retained ? "Retained" : "Independent", a.id);
        if (!retained) {
          const r: Recall = {
            id: randomUUID(),
            sessionId: s.id,
            sourceAttemptId: a.id,
            dueAt: this.now() + RETENTION_MS,
            completedAt: null,
            activeSessionId: null,
          };
          this.run(
            "INSERT INTO recalls VALUES(?,?,?,?)",
            r.id,
            s.id,
            owner,
            JSON.stringify(r),
          );
        }
      }
      this.save(owner, s);
    });
  }
  fail(owner: string, attemptId: string, token: string, message: string) {
    this.run(
      "UPDATE attempts SET status='pending',error=?,lease=NULL,lease_until=NULL WHERE id=? AND owner=? AND lease=?",
      message,
      attemptId,
      owner,
      token,
    );
  }
  beginCoach(owner: string, sessionId: string, question: string) {
    return this.tx(() => {
      const s = this.session(owner, sessionId);
      if (s.stage !== "guided")
        throw Error("独立检查期间不能调用教练，请先返回引导。");
      const text = z.string().trim().min(1).max(1500).parse(question);
      s.coach ??= [];
      if (s.coach.length >= 6)
        throw Error("本次引导的 AI 追问已达上限；可继续使用固定讲解完成练习。");
      const turn = { id: randomUUID(), question: text, at: this.now() };
      s.coach.push(turn);
      this.save(owner, s);
      return turn;
    });
  }
  finishCoach(owner: string, sessionId: string, turnId: string, reply: string) {
    return this.tx(() => {
      const s = this.session(owner, sessionId);
      if (s.stage !== "guided") throw Error("阶段已改变，过期教练回复未写入。");
      const turn = s.coach?.find((t) => t.id === turnId);
      if (!turn || turn.reply) throw Error("教练记录不可覆盖。");
      turn.reply = z.string().max(6000).parse(reply);
      this.save(owner, s);
    });
  }
  recordProviderFailure(
    owner: string,
    operation: "evaluate" | "coach" | "testConnection" | "transcribe",
    attemptId: string | null,
    diagnostic: ProviderDiagnostic,
  ) {
    if (
      attemptId &&
      !this.one(
        "SELECT id FROM attempts WHERE id=? AND owner=?",
        attemptId,
        owner,
      )
    )
      throw Error("找不到原始答案。");
    const safe = ProviderDiagnosticSchema.parse(diagnostic);
    const id = randomUUID();
    this.run(
      "INSERT INTO provider_failures VALUES(?,?,?,?,?,?)",
      id,
      owner,
      attemptId,
      this.now(),
      operation,
      JSON.stringify(safe),
    );
    return id;
  }
  usageCount(owner: string) {
    return Number(
      this.one(
        "SELECT count FROM usage WHERE owner=? AND day=?",
        owner,
        new Date(this.now()).toISOString().slice(0, 10),
      )?.count ?? 0,
    );
  }
  reserveCall(owner: string, limit: number) {
    this.tx(() => {
      const day = new Date(this.now()).toISOString().slice(0, 10);
      const n = Number(
        this.one("SELECT count FROM usage WHERE owner=? AND day=?", owner, day)
          ?.count ?? 0,
      );
      if (n >= limit)
        throw Error("已达到今日 API 调用上限；原始答案已保存，可明日重试。");
      this.run(
        "INSERT INTO usage VALUES(?,?,1) ON CONFLICT(owner,day) DO UPDATE SET count=count+1",
        owner,
        day,
      );
    });
  }
}
