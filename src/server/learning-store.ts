import { registeredAtUrl } from "../domains/finance/question-registry";
import { verifiedReplyTarget } from "./zhihu/related";
import {closeReady,receipt,handoff} from "../domain/lesson-round";
import { assertContinuationDelta, collectOwnerContinuationHistory } from "../domain/learning-delta";
import {chainGuide,selectChainCase} from "../domains/finance/chain-lesson";
import { foundationGuide } from "../domains/finance/foundation-practice";
import { knownLiveTitle } from "./zhihu/questions";
import { isPilotNode, nextInvestigation, workingCapitalNode } from "../domain/continuous-exploration";
import { workingCapitalGuide } from "../domains/finance/working-capital";
import { snapshotHash } from "../domain/curriculum";
import { financeResourceNote } from "../domain/provenance";
import { selectFinanceNode } from "./finance-pack";
import { declaredGrounding, verifyFrozenTask } from "./retrieval/local";
import { instantGuideForNode } from "../domains/finance/instant-guides";
import { backupTransferForNode } from "../domains/finance/backup-transfers";
import {
  validatePresentation,
  restoreDraft,
  composeAnswer,
} from "../domain/task-presentation";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import {
  preferencesSchema,
  planSchema,
  guideSchema,
  coachingSchema,
  transferSchema,
  transferReviewSchema,
  transferForm,
  LearningRuleError,
  validateTransfer,
  assertFreshTask,
  evaluateEvidence,
  evaluateStructuredChoices,
  interleaveDiagnosticOptions,
  interleaveStanceOptions,
  canStartTransfer,
  extractZhihuQuestionUrl,
  zhihuLinkSchema,
  PROMPT_VERSION,
  RUBRIC_VERSION,
  RECALL_INTERVAL,
  type Session,
  type Generation,
  type ModelStamp,
} from "../domain/general";
const uid = () => randomUUID();
const content = z.string().trim().min(1).max(16000);
const hash = (v: unknown) =>
  createHash("sha256").update(JSON.stringify(v)).digest("hex");
function parseClue(value: unknown, session: Session) {
  return value
    ? z
        .object({
          questionUrl: z.literal(session.originQuestion?.url || "missing"),
          answerUrl: z
            .url()
            .regex(
              /^https:\/\/www\.zhihu\.com\/(?:question\/\d+\/answer|answer)\/\d+\/?$/,
            ),
          summary: z.string().trim().min(1).max(240),
        })
        .parse(value)
    : undefined;
}
type Result = { id: string; attemptId?: string; turnId?: string };
export class LearningStore {
  private db: DatabaseSync;
  constructor(
    path: string,
    private now: () => number = Date.now,
  ) {
    if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(
      "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS learning_sessions(id TEXT PRIMARY KEY,owner TEXT NOT NULL,payload TEXT NOT NULL); CREATE TABLE IF NOT EXISTS learning_operations(owner TEXT NOT NULL,id TEXT NOT NULL,hash TEXT NOT NULL,result TEXT NOT NULL,session_id TEXT,PRIMARY KEY(owner,id));",
    );
  }
  close() {
    this.db.close();
  }
  private transaction<T>(fn: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const r = fn();
      this.db.exec("COMMIT");
      return r;
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
  get(owner: string, id: string): Session {
    const row = this.db
      .prepare("SELECT payload FROM learning_sessions WHERE id=? AND owner=?")
      .get(id, owner) as { payload: string } | undefined;
    if (!row) throw Error("这次学习不存在，请返回学习记录。");
    const s = JSON.parse(row.payload) as Session;
    s.practiceId ??= s.guide ? "migrated-practice:" + s.id : null;
    s.practiceHistory ??= [];
    return s;
  }
  list(owner: string): Session[] {
    return (
      this.db
        .prepare(
          "SELECT payload FROM learning_sessions WHERE owner=? ORDER BY rowid DESC",
        )
        .all(owner) as { payload: string }[]
    ).map((r) => {
      const s = JSON.parse(r.payload) as Session;
      s.practiceId ??= s.guide ? "migrated-practice:" + s.id : null;
      s.practiceHistory ??= [];
      return s;
    });
  }
  exposures(owner: string, fullHistory = false) {
    const ordered = this.list(owner)
      .flatMap((s) => s.exposures)
      .sort((a, b) => a.model.at - b.model.at);
    return fullHistory ? ordered : ordered.slice(-30);
  }
  transferOrigin(owner: string, s: Session) {
    if (s.guide) {
      // Align FIN-PROFIT Practice Space transfer origin to the real Friday-payroll workbench task & explored states
      // (only when Practice Space exploration occurred, keeping legacy baseline sessions 100% unchanged).
      if (
        s.grounding?.node.id === "FIN-PROFIT" &&
        !s.generatedContinuation &&
        ((s.judgmentHistory?.length || 0) > 0 || (s.exploredModes?.length || 0) > 0)
      ) {
        const exploredLine =
          s.exploredModes && s.exploredModes.length > 0
            ? `已探索情境：${s.exploredModes.join("、")}。`
            : "";
        return {
          ...s.guide.practice,
          title: "周五发薪经营判断：1,000 万赊销与 600 万已付成本",
          context:
            "企业刚交付一笔 1,000 万元大订单并已支付 600 万元成本，客户约定 90 天账期，但周五必须发放员工工资。",
          material: `简化示例数据：确认收入 1,000 万元，已付成本 600 万元，客户账期 90 天（未回款时利润表 +400 万、现金流量表 -600 万、应收账款 +1,000 万）。${exploredLine}`,
          question:
            "为什么账面盈利 +400 万仍可能面临发薪压力？拍板前还必须核查哪些关键现金与信用依据？",
        };
      }
      return s.guide.practice;
    }
    if (s.parentId && s.parentRecallId) {
      const parent = this.get(owner, s.parentId);
      const recall = parent.recalls.find((r) => r.id === s.parentRecallId);
      return parent.attempts.find((a) => a.id === recall?.sourceAttemptId)?.task
        .data;
    }
    return undefined;
  }
  private save(owner: string, s: Session) {
    const old = this.get(owner, s.id);
    for (const original of old.attempts) {
      const a = s.attempts.find((a) => a.id === original.id);
      if (
        !a ||
        JSON.stringify([
          a.text,
          a.learnerProse ?? null,
          a.stance ?? null,
          a.selectedOptionIds ?? [],
          Boolean(a.scaffoldOpened),
          a.task,
          a.assisted,
          a.createdAt,
          a.rubricVersion,
        ]) !==
          JSON.stringify([
            original.text,
            original.learnerProse ?? null,
            original.stance ?? null,
            original.selectedOptionIds ?? [],
            Boolean(original.scaffoldOpened),
            original.task,
            original.assisted,
            original.createdAt,
            original.rubricVersion,
          ])
      )
        throw Error("原始作答不能覆盖。");
    }
    s.version++;
    this.db
      .prepare("UPDATE learning_sessions SET payload=? WHERE id=? AND owner=?")
      .run(JSON.stringify(s), s.id, owner);
  }
  private insert(owner: string, s: Session) {
    this.db
      .prepare("INSERT INTO learning_sessions VALUES(?,?,?)")
      .run(s.id, owner, JSON.stringify(s));
  }
  private previous(
    owner: string,
    id: string,
    fingerprint: string,
  ): Result | undefined {
    const row = this.db
      .prepare(
        "SELECT hash,result FROM learning_operations WHERE owner=? AND id=?",
      )
      .get(owner, id) as { hash: string; result: string } | undefined;
    if (!row) return;
    if (row.hash !== fingerprint) throw Error("操作标识已使用，请刷新后重试。");
    return JSON.parse(row.result);
  }
  private remember(
    owner: string,
    id: string,
    fingerprint: string,
    result: Result,
  ) {
    this.db
      .prepare("INSERT INTO learning_operations VALUES(?,?,?,?,?)")
      .run(owner, id, fingerprint, JSON.stringify(result), result.id);
  }
  private fresh(topic: string, preferences: unknown): Session {
    return {
      id: uid(),
      lessonEdition:1,
      topic: content.max(1000).parse(topic),
      preferences: preferencesSchema.parse(preferences),
      createdAt: this.now(),
      version: 0,
      stage: "planning",
      plan: null,
      diagnosis: "",
      guide: null,
      practiceId: null,
      practiceHistory: [],
      turns: [],
      task: null,
      attempts: [],
      evidence: [],
      recalls: [],
      draft: "",
      draftState: null,
      revisionDrafts: {},
      exposures: [],
      pending: null,
      error: null,
      mode: "practice",
      parentId: null,
      parentRecallId: null,
      recallAssisted: false,
      needsConsolidation: false,
      runs: [],
    };
  }
  private recordJudgment(
    s: Session,
    text: string,
    stageLabel: string,
    source: unknown,
  ) {
    const clue = parseClue(source, s);
    const history = s.judgmentHistory || [];
    const last = history.at(-1);
    if (
      last?.text === text &&
      (!clue ||
        (last.clue?.answerUrl === clue.answerUrl &&
          last.clue.summary === clue.summary))
    )
      return last.id;
    const revision = {
      id: uid(),
      at: this.now(),
      text,
      stageLabel,
      ...(clue ? { clue } : {}),
    };
    s.judgmentHistory = [...history, revision].slice(-16);
    return revision.id;
  }
  private createSession(input: Record<string, unknown>) {
    const grounding =
      input.nodeId === undefined ? undefined : selectFinanceNode(input.nodeId);
    const s = this.fresh(
      grounding?.node.name || String(input.intakeTitle || input.topic || ""),
      input.preferences || {},
    );
    if (grounding) {
      s.grounding = grounding;
      const packQuestions = grounding.node.zhihuQuestions || [];
      const requestedUrl =
        typeof input.questionUrl === "string" ? input.questionUrl : null;
      const matchedQ =
        (requestedUrl && packQuestions.find((q) => q.url === requestedUrl)) ||
        packQuestions.find((q) => q.role === "hook") ||
        packQuestions[0];
      if (matchedQ) {
        s.originQuestion = {
          id: matchedQ.id,
          title: matchedQ.title,
          url: matchedQ.url,
          source: matchedQ.source,
          verifiedAt: matchedQ.verifiedAt,
          reason: matchedQ.teaser,
        };
      }
      if (input.instantStart === true && grounding.node.starterHook) {
        const h = grounding.node.starterHook;
        s.plan = {
          title: h.hookHeadline,
          goal: h.goal,
          why: h.why,
          minutes: s.preferences.minutes,
          diagnosticQuestion: `${h.scenario}\n${h.prompt}`,
          diagnosticChoice: {
            scenario: h.scenario,
            prompt: h.prompt,
            optionA: h.optionA,
            optionB: h.optionB,
          },
          assumptions: [],
          tags: [grounding.node.id],
        };
        s.stage = "diagnostic";
      }
    } else {
      const pasted = extractZhihuQuestionUrl(s.topic);
      if (pasted) {
        const qid = pasted.split("/").pop() || "custom";
        s.originQuestion = {
          id: `zhihu-${qid}`,
          title: s.topic.replace(pasted, "").trim() || `知乎问题 #${qid}`,
          url: pasted,
          source: "user_pasted",
          verifiedAt: new Date(this.now()).toISOString().slice(0, 10),
        };
      }
    }
    if (input.questionTitle && typeof input.questionUrl === "string") {
      const url = extractZhihuQuestionUrl(input.questionUrl);
      if (!url || url !== input.questionUrl)
        throw Error("需要规范的知乎问题链接。");
      const registered = registeredAtUrl(url);
      s.originQuestion = zhihuLinkSchema.parse({
        id: "zhihu-" + url.split("/").pop(),
        url,
        title: registered?.title || knownLiveTitle(url) || input.questionTitle,
        source: registered
          ? "verified_seed"
          : knownLiveTitle(url)
            ? "live_api"
            : "user_pasted",
        verifiedAt:
          registered?.verifiedAt ||
          new Date(this.now()).toISOString().slice(0, 10),
      });
    }
    if (typeof input.intakeTitle === "string") {
      s.topic = content.max(1000).parse(input.intakeTitle);
      if (!input.questionUrl) s.originQuestion = null;
    }
    if (input.intakeCandidates)
      s.intakeCandidates = z
        .array(z.string().regex(/^FIN-[A-Z0-9-]+$/))
        .max(2)
        .parse(input.intakeCandidates);
    if (Array.isArray(input.intakeObjectives) && grounding) s.intakeObjectives=grounding.node.objectives.filter(o=>(input.intakeObjectives as unknown[]).includes(o.id)).map(o=>o.id);
    if(!grounding && typeof input.coverageNote==="string") s.coverageNote=input.coverageNote.slice(0,240);
    if (typeof input.intakeDemand === "string")
      s.intakeDemand = input.intakeDemand.slice(0, 80);
    const seenTitles = Array.isArray(input.seenCaseTitles)
      ? new Set(input.seenCaseTitles.filter((t): t is string => typeof t === "string"))
      : undefined;
    const sameNodeRepeat = input.sameLineageHasTarget === true;
    const chain=grounding && selectChainCase(grounding.node.id,input.strategy==="probe"?"probe":"extend",typeof input.followUp==="string"?input.followUp:undefined,seenTitles,sameNodeRepeat);
    if(chain) s.roundWork={case:structuredClone(chain)};
    const reviewedGuide = grounding && (chain?chainGuide(grounding,chain):grounding.node.id === workingCapitalNode ? workingCapitalGuide(grounding) : foundationGuide(grounding));
    if (grounding && reviewedGuide) {
      s.stage = "practice";
      s.plan = {
        title: grounding.node.name,
        goal: grounding.node.objectives[0].description,
        why: reviewedGuide.explanation,
        minutes: s.preferences.minutes,
        diagnosticQuestion: reviewedGuide.practice.question,
        assumptions: [],
        tags: [grounding.node.id],
      };
      s.guide = reviewedGuide;
      s.guideSourceIds = grounding.resources.map((r) => r.id);
      s.practiceId = uid();
    }
    return s;
  }
  command(
    owner: string,
    op: string,
    action: string,
    id: string | null,
    input: Record<string, unknown>,
  ): Result {
    return this.transaction(() => {
      const fingerprint = hash({ action, id, input }),
        previous = this.previous(owner, op, fingerprint);
      if (previous) return previous;
      if (action === "create") {
        const s = this.createSession(input);
        this.insert(owner, s);
        const result = { id: s.id };
        this.remember(owner, op, fingerprint, result);
        return result;
      }
      const s = this.get(owner, id!);
      let result: Result = { id: s.id };
      if (action === "cancel") {
        if (s.pending?.requestId === input.requestId) {
          s.pending = null;
          s.error = "已停止，进度已保留。";
        }
      } else if (action === "draft") {
        if (
          input.stage !== s.stage ||
          input.taskId !== s.task?.id ||
          (s.stage === "practice" && input.practiceId !== s.practiceId)
        )
          throw Error("学习步骤已变化，草稿未覆盖。");
        if (input.afterTurnId !== (s.turns.at(-1)?.id ?? null))
          throw Error("作答轮次已变化，旧草稿未覆盖。");
        const fields =
          s.stage === "practice"
            ? s.guide?.practice.answerFields || []
            : s.task?.data.answerFields || [];
        s.draftState = input.draftState
          ? restoreDraft(fields, input.draftState, "")
          : null;
        s.draft = s.draftState
          ? composeAnswer(fields, s.draftState.values, s.draftState.reasoning)
          : z.string().max(16000).parse(input.text);
      } else {
        if (s.pending && s.pending.until > this.now())
          throw Error("请等待当前操作完成，或先停止。");
        s.pending = null;
        s.error = null;
        if (typeof input.alternateCondition==="boolean" && ["continue","record_judgment"].includes(action) && s.stage==="practice" && s.grounding && foundationGuide(s.grounding)) s.alternateCondition=input.alternateCondition;
        if (input.workingCapitalInputs && ["continue","record_judgment"].includes(action) && s.stage==="practice" && s.grounding?.node.id===workingCapitalNode) {
          const change = z.number().int().min(-30).max(60).multipleOf(5);
          s.workingCapitalInputs = z.object({receivables:change,inventory:change}).parse(input.workingCapitalInputs);
        }
        if (action === "select_thread" || action === "save_reply") {
          if (["independent","submitted"].includes(s.stage)) throw Error("请先完成独立检验。");
          if(action==="select_thread") s.replyQuestion=input.url===null?null:verifiedReplyTarget(s,z.string().parse(input.url));
          else {
            if(!s.replyQuestion || s.replyQuestion.url!==input.targetUrl) throw Error("回复对象已经改变，请重新打开草稿。");
            s.replyDrafts={...s.replyDrafts,[s.replyQuestion.url]:content.parse(input.text)};
            s.replyTargets={...s.replyTargets,[s.replyQuestion.url]:s.replyQuestion};
          }
        } else if(action==="case_check" || action==="case_compare"){
          const w=s.roundWork;
          if(s.stage!=="practice" || !w?.case || input.practiceId!==s.practiceId || s.closedRound) throw Error("这堂课的练习已变化。");
          if(action==="case_check"){
            if(w.choice!==undefined) throw Error("已经记录了第一次判断。");
            w.choice=z.number().int().min(0).max(1).parse(input.choice);
            this.recordJudgment(s,w.case.choices[w.choice],"情境小测",null);
          }else{
            if(w.choice===undefined) throw Error("请先判断初始条件。");
            const prediction=content.parse(input.text);
            w.compared=true;
            this.recordJudgment(s,prediction,"改变条件后",null);
            s.draft="";s.draftState=null;
          }
        } else if(action==="close_round" || action==="collect_round"){
          if(!["practice","complete"].includes(s.stage)) throw Error("当前不能收尾。");
          if(!s.closedRound){if(!closeReady(s))throw Error("请先完成本轮判断和条件对照，再收尾。");s.closedRound=receipt(s,this.now());}
          if(action==="collect_round") s.collectedRoundAt ||= this.now();
        } else if (action === "continue") {
          if(!s.closedRound && !(s.stage==="complete" && closeReady(s))) throw Error("请先完成本轮收尾。");
          const node = s.grounding?.node.id;
          if (!["practice", "complete"].includes(s.stage)) throw Error("请在实践或复盘时继续探索。");
          const prompt = z.string().trim().max(600).parse(input.followUp ?? "");
          const closed=s.stage==="complete"?receipt(s,this.now()):s.closedRound!;
          const judgment=closed.judgment,revisionId=closed.revisionId;
          const legacy = isPilotNode(node) ? nextInvestigation(node,judgment,prompt) : undefined;
          const next = input.routeConfirmed === true || !legacy
            ? { node: typeof input.routeNode === "string" ? input.routeNode : null, followUp:content.parse(prompt), reason:"承接上一次判断，沿你的问题继续", activity: legacy && legacy.node===input.routeNode ? legacy.activity : input.routeNode ? "objective" as const : "general" as const }
            : legacy;
          const ownerSessions = this.list(owner);
          const existing = ownerSessions.find(child => child.continuation?.fromId === s.id && child.continuation.revisionId === revisionId && child.continuation.followUp === next.followUp && (child.grounding?.node.id || null)===next.node);
          if (existing) result.id = existing.id;
          else {
            const history = collectOwnerContinuationHistory(ownerSessions, s, next.node);
            const prior = handoff(s, closed, next.node, history);
            const child = this.createSession({
              strategy: prior.strategy,
              followUp: next.followUp,
              seenCaseTitles: history.seenCaseTitles,
              sameLineageHasTarget: history.sameLineageHasTarget,
              nodeId: next.node ?? undefined,
              topic: next.followUp,
              ...(input.routeConfirmed ? {intakeTitle:next.followUp,intakeObjectives:input.intakeObjectives,coverageNote:input.coverageNote,questionTitle:input.questionTitle,questionUrl:input.questionUrl} : {}),
              preferences: s.preferences,
              instantStart: true,
            });
            child.topic = next.followUp;
            child.continuation = {handoff:prior,fromId:s.id, revisionId, judgment, followUp:next.followUp, reason:next.reason, activity:next.activity};
            if (next.node === node && !input.routeConfirmed) child.originQuestion = s.originQuestion;
            if (!child.roundWork?.case) {
              // D-041: Never hijack a continuation with canned instantGuideForNode / FIN-PROFIT workbench.
              // Route into explicit LearningDelta planning & delta-verified guide generation instead.
              child.stage = "planning";
              child.plan = null;
              child.guide = null;
              child.practiceId = null;
              child.generatedContinuation = true;
            }
            if(!next.node)child.continuation.reason="从上一课出发，探索一个新问题";
            this.insert(owner, child);
            result.id = child.id;
          }
        } else if (action === "resume_practice") {
          if (s.stage !== "independent" || !s.guide || s.task?.id !== input.taskId) throw Error("本题已变化，请刷新。");
          s.stage = "practice";
          s.task = null;
          s.draft = s.judgmentHistory?.at(-1)?.text || "";
          s.draftState = null;
        } else if (action === "expose_scaffold") {
          if (s.stage !== "independent" || !s.task || input.taskId !== s.task.id) throw Error("检验题已变化。");
          s.exposedTaskId = s.task.id;
        } else if (action === "diagnose") {
          if (s.stage !== "diagnostic") throw Error("学习步骤已变化，请刷新。");
          s.diagnosis = content.parse(input.text);
          s.draft = "";
          s.draftState = null;
          if (s.grounding?.node.id === "FIN-PROFIT") {
            s.exploredModes = [];
            s.judgmentHistory =
              s.diagnosis !== "先让我动手试一下"
                ? [
                    {
                      id: uid(),
                      stageLabel: "第一次尝试",
                      text: s.diagnosis,
                      at: this.now(),
                    },
                  ]
                : [];
          }
          const instant =
            input.instantGuide === true &&
            s.grounding &&
            !s.generatedContinuation &&
            !s.continuation
              ? instantGuideForNode(s.grounding.node.id, s.diagnosis)
              : null;
          if (instant && s.grounding) {
            const g = declaredGrounding(s.grounding, instant.sourceIds);
            const built = guideSchema.parse(instant.guide);
            built.practice.criteria = structuredClone(g.node.rubric.criteria);
            built.practice.resourceNote = financeResourceNote;
            validatePresentation(built.practice);
            s.guideSourceIds = g.declaredSourceIds;
            s.guide = built;
            s.practiceId = uid();
            s.turns = [];
            s.storyProgress = {
              step: 0,
              checkAnswers: {},
              completedAt: null,
              lensCollectedAt: null,
            };
            s.stage = "practice";
          } else {
            s.stage = "preparing";
          }
        } else if (action === "refresh_guide") {
          if (s.stage !== "practice") throw Error("当前步骤无法重新生成讲解。");
          s.stage = "preparing";
          s.draft = "";
          s.draftState = null;
        } else if (action === "story") {
          if (
            s.stage !== "practice" ||
            input.practiceId !== s.practiceId ||
            !s.guide?.story
          )
            throw Error("原理卡片步骤已变化，请刷新。");
          const current = s.storyProgress || {
            step: 0,
            checkAnswers: {},
            completedAt: null,
            lensCollectedAt: null,
          };
          const checks = s.guide.story.checks;
          const nextAnswers = { ...current.checkAnswers };
          if (typeof input.checkId === "string" && (input.choice === "A" || input.choice === "B")) {
            if (!checks.some((c) => c.id === input.checkId))
              throw Error("辨析题标识无效。");
            nextAnswers[input.checkId] = input.choice;
          }
          const allAnswered = checks.every((c) => nextAnswers[c.id] === "A" || nextAnswers[c.id] === "B");
          const requestedStep =
            typeof input.step === "number" && Number.isInteger(input.step)
              ? Math.max(0, Math.min(4, input.step))
              : current.step;
          const w=s.roundWork ||= {};
          w.visited=[...new Set([0,...(w.visited||[]),requestedStep])];
          const collectLens = input.collectLens === true && allAnswered;
          s.storyProgress = {
            step: requestedStep,
            checkAnswers: nextAnswers,
            completedAt:
              current.completedAt || (allAnswered ? this.now() : null),
            lensCollectedAt:
              current.lensCollectedAt || (collectLens ? this.now() : null),
          };
        } else if (action === "record_judgment") {
          if (s.stage !== "practice" && s.stage !== "complete") {
            throw Error("当前阶段不支持记录判断演变。");
          }
          if(s.closedRound && s.stage==="practice") throw Error("本轮已收尾。");
          if(s.stage==="practice" && (s.grounding?.node.id===workingCapitalNode || (s.grounding && foundationGuide(s.grounding)))){
            const w=s.roundWork ||= {};
            if(input.checked===true)w.checked=true;
            if(input.compared===true)w.compared=true;
          }
          if(s.grounding?.node.id==="FIN-PROFIT" && typeof input.text==="string" && input.text.trim()) (s.roundWork ||= {}).checked=true;
          if (typeof input.exploredMode === "string" && input.exploredMode.trim()) {
            const m = input.exploredMode.trim().slice(0, 80);
            const prevModes = s.exploredModes || [];
            if (!prevModes.includes(m)) {
              s.exploredModes = [...prevModes, m].slice(-12);
            }
          }
          if (typeof input.text === "string" && input.text.trim()) {
            const cleanText = content.parse(input.text);
            const stageLabel =
              typeof input.stageLabel === "string" && input.stageLabel.trim()
                ? input.stageLabel.trim().slice(0, 40)
                : "探索修订";
            this.recordJudgment(s,cleanText,stageLabel,input.clue);
          }
        } else if (action === "practice") {
          if (
            s.stage !== "practice" ||
            s.turns.length >= 8 ||
            input.practiceId !== s.practiceId
          )
            throw Error("请进入独立应用，或重新开始一次学习。");
          const turnId = uid();
          s.turns.push({
            id: turnId,
            text: content.parse(input.text),
            response: null,
            at: this.now(),
          });
          if (typeof input.exploredMode === "string" && input.exploredMode.trim()) {
            const m = input.exploredMode.trim().slice(0, 80);
            const prevModes = s.exploredModes || [];
            if (!prevModes.includes(m)) {
              s.exploredModes = [...prevModes, m].slice(-12);
            }
          }
          if (typeof input.judgmentText === "string" && input.judgmentText.trim()) {
            const cleanJudgment = content.parse(input.judgmentText);
            const stageLabel =
              typeof input.stageLabel === "string" && input.stageLabel.trim()
                ? input.stageLabel.trim().slice(0, 40)
                : "推演更新";
            const history = s.judgmentHistory || [];
            const last = history.at(-1);
            if (!last || last.text !== cleanJudgment) {
              s.judgmentHistory = [
                ...history,
                {
                  id: uid(),
                  stageLabel,
                  text: cleanJudgment,
                  at: this.now(),
                },
              ].slice(-16);
            }
          }
          s.draft = "";
          s.draftState = null;
          result.turnId = turnId;
        } else if (action === "fallback_transfer") {
          const allowed =
            (s.stage === "practice" && canStartTransfer(s)) ||
            s.stage === "independent" ||
            (s.stage === "preparing" &&
              s.mode === "recall" &&
              !s.recallAssisted);
          if (!allowed) throw Error("学习步骤已变化，请刷新。");
          const prior = this.transferOrigin(owner, s);
          if (!prior || !s.grounding) {
            throw new LearningRuleError(
              "该主题暂无内置备用新题，请重试生成或先收下结论卡结束本轮。",
            );
          }
          const sourceIds =
            s.guideSourceIds && s.guideSourceIds.length > 0
              ? s.guideSourceIds
              : s.grounding.resources.map((r) => r.id);
          const grounding = declaredGrounding(s.grounding, sourceIds);
          const requiredForm = transferForm(prior.outputForm);
          const built = backupTransferForNode(
            grounding.node.id,
            grounding.node.rubric.criteria,
            grounding.declaredSourceIds || sourceIds,
            requiredForm,
          );
          if (!built) {
            throw new LearningRuleError(
              "该主题暂无内置备用新题，请重试生成或先收下结论卡结束本轮。",
            );
          }
          built.transfer.task.resourceNote = financeResourceNote;
          const task = validateTransfer(prior, built.transfer, built.review);
          if (task.stanceOptions?.length) {
            task.stanceOptions = interleaveStanceOptions(task.stanceOptions);
          }
          if (task.diagnosticOptions?.length) {
            task.diagnosticOptions = interleaveDiagnosticOptions(
              task.diagnosticOptions,
            );
          }
          assertFreshTask(task, this.exposures(owner, Boolean(s.grounding)));
          const stamp: ModelStamp = {
            model: "curated-backup-transfer",
            effort: "none",
            promptVersion: PROMPT_VERSION,
            at: this.now(),
          };
          s.task = {
            id: uid(),
            data: task,
            model: stamp,
            review: built.review,
            grounding,
          };
          s.task.integrityHash = snapshotHash({ data: s.task.data, grounding });
          s.exposures.push(s.task);
          s.stage = "independent";
          s.draft = "";
          s.draftState = null;
          s.runs.push(stamp);
        } else if (action === "help") {
          if (s.stage !== "independent" || s.task?.id !== input.taskId)
            throw Error("任务已变化，请刷新。");
          s.stage = "preparing";
          s.recallAssisted = true;
          s.diagnosis += "\n需要更多帮助。待解释任务：" + s.task!.data.question;
          s.task = null;
          s.draft = "";
          s.draftState = null;
        } else if (action === "submit") {
          if (s.stage !== "independent" || s.task?.id !== input.taskId)
            throw Error("任务已变化，请刷新后提交。");
          const origin = this.transferOrigin(owner, s);
          if (!origin || !s.task?.review)
            throw Error("这道任务需要重新生成，请换一道任务。");
          validateTransfer(
            origin,
            {
              task: s.task.data,
              changes: s.task.review.dimensions,
              rationale: s.task.review.reason,
            },
            s.task.review,
          );
          assertFreshTask(
            s.task.data,
            this.exposures(owner,Boolean(s.grounding)).filter((t) => t.id !== s.task!.id),
          );
          const learnerProse =
            typeof input.learnerProse === "string" &&
            input.learnerProse.trim().length > 0
              ? content.parse(input.learnerProse)
              : null;
          const stance =
            typeof input.stance === "string" && input.stance.trim().length > 0
              ? z.string().trim().max(200).parse(input.stance)
              : null;
          const selectedCheckpoints = Array.isArray(input.selectedCheckpoints)
            ? z
                .array(z.string().trim().min(1).max(200))
                .max(6)
                .parse(input.selectedCheckpoints)
            : [];
          const selectedOptionIds = Array.isArray(input.selectedOptionIds)
            ? z
                .array(z.string().trim().min(1).max(32))
                .max(6)
                .parse(input.selectedOptionIds)
            : [];
          const scaffoldOpened = input.scaffoldOpened === true || Boolean(s.exposedTaskId && s.exposedTaskId === s.task?.id);
          const attempt = {
            id: uid(),
            text: content.parse(input.text),
            ...(stance ? { stance } : {}),
            ...(selectedCheckpoints.length ? { selectedCheckpoints } : {}),
            ...(selectedOptionIds.length ? { selectedOptionIds } : {}),
            ...(learnerProse ? { learnerProse } : {}),
            ...(scaffoldOpened ? { scaffoldOpened: true } : {}),
            task: structuredClone(s.task!),
            assisted: s.mode === "recall" && s.recallAssisted,
            createdAt: this.now(),
            rubricVersion: s.task?.grounding
              ? s.task.grounding.node.rubric.id +
                "/" +
                s.task.grounding.node.rubric.version
              : RUBRIC_VERSION,
            assessment: null,
            evaluatedBy: null,
            revision: "",
            contribution: { text: "", copiedAt: null },
            error: null,
          };
          s.attempts.push(attempt);
          s.stage = "submitted";
          s.draft = "";
          s.draftState = null;
          result.attemptId = attempt.id;
        } else if (
          action === "revision" ||
          action === "contribution" ||
          action === "copied"
        ) {
          const a = s.attempts.find((a) => a.id === input.attemptId);
          if (!a?.assessment) throw Error("请先完成评估。");
          if (action === "revision")
            a.revision = z.string().max(16000).parse(input.text);
          if (action === "contribution")
            a.contribution = {
              text: z.string().max(16000).parse(input.text),
              copiedAt: null,
            };
          if (action === "copied") {
            if (!a.contribution.text) throw Error("请先保存分享草稿。");
            a.contribution.copiedAt = this.now();
          }
        } else if(action==="reviewed_fallback"){
          if(!s.generatedContinuation || !s.grounding || !["preparing","planning","diagnostic"].includes(s.stage)) throw Error("当前没有对应的资料课。");
          const g=s.grounding, authored=selectChainCase(g.node.id,s.continuation?.handoff?.strategy==="probe"?"probe":"extend");
          const fixed=authored ? chainGuide(g,authored) : g.node.id===workingCapitalNode ? workingCapitalGuide(g) : foundationGuide(g) || instantGuideForNode(g.node.id,s.continuation?.judgment || "")?.guide;
          if(authored)s.roundWork={case:structuredClone(authored)};
          if(!fixed)throw Error("尚无这个问题的资料课。");
          s.guide=guideSchema.parse(fixed);s.guide.practice.criteria=g.node.rubric.criteria;s.guideSourceIds=g.resources.map(r=>r.id);
          s.practiceId=uid();s.stage="practice";s.generatedContinuation=false;s.coverageNote="本次使用已核对的资料，练习范围："+g.node.objectives[0].description;
        } else if(action==="new_application"){
          if(s.stage!=="complete" || !s.attempts.at(-1)?.assessment)throw Error("请先完成复盘。");
          s.closedRound=receipt(s,this.now());
          s.stage="practice";
          s.task=null; s.error=null;
        } else if (action === "retry") {
          if (s.stage !== "complete") throw Error("请先完成当前任务。");
          s.stage = "preparing";
          s.task = null;
          s.turns = [];
          s.recallAssisted = true;
          s.needsConsolidation = false;
        } else if (action === "recall") {
          const r = s.recalls.find((r) => r.id === input.recallId);
          if (!r || r.completedAt || r.dueAt > this.now())
            throw Error("还没到回访时间。");
          if (r.activeSessionId) {
            result.id = r.activeSessionId;
          } else {
            const child = this.fresh(s.topic, s.preferences);
            child.grounding = structuredClone(
              s.attempts.find((a) => a.id === r.sourceAttemptId)?.task
                .grounding,
            );
            child.originQuestion = s.originQuestion
              ? structuredClone(s.originQuestion)
              : null;
            Object.assign(child, {
              stage: "preparing",
              plan: s.plan,
              mode: "recall",
              parentId: s.id,
              parentRecallId: r.id,
              diagnosis: "延迟回访：不提供讲解，直接检验迁移。",
            });
            this.insert(owner, child);
            r.activeSessionId = child.id;
            result.id = child.id;
          }
        } else if (action === "delete") {
          const ids = new Set([s.id]);
          let changed = true;
          while (changed) {
            changed = false;
            for (const child of this.list(owner)) {
              if (
                child.parentId &&
                ids.has(child.parentId) &&
                !ids.has(child.id)
              ) {
                ids.add(child.id);
                changed = true;
              }
            }
          }
          for (const session of this.list(owner)) {
            for (const r of session.recalls) {
              if (r.activeSessionId && ids.has(r.activeSessionId))
                r.activeSessionId = null;
            }
            if (!ids.has(session.id)) {
              if (session.continuation && ids.has(session.continuation.fromId)) delete session.continuation;
              this.save(owner, session);
            }
          }
          for (const target of ids) {
            this.db
              .prepare(
                "DELETE FROM learning_operations WHERE owner=? AND session_id=?",
              )
              .run(owner, target);
            this.db
              .prepare("DELETE FROM learning_sessions WHERE owner=? AND id=?")
              .run(owner, target);
          }
          return result;
        } else throw Error("未知操作。");
      }
      this.save(owner, s);
      this.remember(owner, op, fingerprint, result);
      return result;
    });
  }
  begin(
    owner: string,
    id: string,
    operation: Generation,
    requestId: string,
    input: Record<string, unknown>,
  ): { token?: string; done?: boolean } {
    return this.transaction(() => {
      const fingerprint = hash({ action: operation, id, input });
      if (this.previous(owner, requestId, fingerprint)) return { done: true };
      const s = this.get(owner, id);
      if (s.pending && s.pending.until > this.now())
        throw Error("正在处理，请稍候。");
      const allowed =
        operation === "plan"
          ? s.stage === "planning"
          : operation === "guide"
            ? s.stage === "preparing" &&
              (s.mode !== "recall" || s.recallAssisted)
            : operation === "coach"
              ? s.stage === "practice" &&
                input.practiceId === s.practiceId &&
                s.turns.at(-1)?.id === input.turnId &&
                s.turns.at(-1)?.response === null
              : operation === "transfer"
                ? (s.stage === "practice" && canStartTransfer(s)) ||
                  s.stage === "independent" ||
                  (s.stage === "preparing" &&
                    s.mode === "recall" &&
                    !s.recallAssisted)
                : operation === "evaluate"
                  ? s.stage === "submitted" &&
                    s.attempts.at(-1)?.id === input.attemptId
                  : false;
      if (!allowed) throw Error("学习步骤已变化，请刷新。");
      const token = uid();
      s.pending = {
        token,
        requestId,
        input,
        operation,
        until: this.now() + (operation === "transfer" ? 270000 : 150000),
      };
      s.error = null;
      this.save(owner, s);
      return { token };
    });
  }
  commit(
    owner: string,
    id: string,
    token: string,
    payload: Record<string, unknown>,
    stamp: ModelStamp,
  ) {
    return this.transaction(() => {
      const s = this.get(owner, id),
        pending = s.pending;
      if (!pending || pending.token !== token || pending.until < this.now())
        throw Error("操作已停止或过期，迟到的结果未保存。");
      const op = pending.operation;
      if (op === "plan") {
        s.plan = planSchema.parse(payload.plan);
        s.stage = "diagnostic";
      }
      if (op === "guide") {
        if (s.guide) s.practiceHistory.push({ guide: s.guide, turns: s.turns });
        const guide = guideSchema.parse(payload.guide);
        if (s.generatedContinuation && s.continuation?.handoff) {
          assertContinuationDelta(
            guide,
            s.continuation.handoff.seenCaseTitles || [],
            s.continuation.handoff.priorLessons || [],
            (msg) => new LearningRuleError(msg),
          );
        }
        if (s.grounding) {
          const g = declaredGrounding(s.grounding, payload.sourceIds);
          guide.practice.criteria = structuredClone(g.node.rubric.criteria);
          guide.practice.resourceNote = financeResourceNote;
          s.guideSourceIds = g.declaredSourceIds;
        }
        s.guide = guide;
        validatePresentation(s.guide.practice);
        s.practiceId = uid();
        s.turns = [];
        s.storyProgress = guide.story
          ? {
              step: 0,
              checkAnswers: {},
              completedAt: null,
              lensCollectedAt: null,
            }
          : null;
        s.draft = "";
        s.draftState = null;
        s.stage = "practice";
      }
      if (op === "coach") {
        const t = s.turns.find(
          (t) => t.id === pending.input.turnId && !t.response,
        );
        if (!t) throw Error("练习已变化。");
        t.response = coachingSchema.parse(payload.coaching);
      }
      if (op === "transfer") {
        const candidate = transferSchema.parse(payload.transfer),
          review = transferReviewSchema.parse(payload.review);
        const prior = this.transferOrigin(owner, s);
        if (!prior) throw Error("缺少迁移起点。");
        const grounding = s.grounding
          ? declaredGrounding(s.grounding, payload.sourceIds)
          : undefined;
        if (grounding) {
          candidate.task.criteria = structuredClone(
            grounding.node.rubric.criteria,
          );
          candidate.task.resourceNote = financeResourceNote;
        }
        const task = validateTransfer(prior, candidate, review);
        if (task.stanceOptions?.length) {
          task.stanceOptions = interleaveStanceOptions(task.stanceOptions);
        }
        if (task.diagnosticOptions?.length) {
          task.diagnosticOptions = interleaveDiagnosticOptions(
            task.diagnosticOptions,
          );
        }
        assertFreshTask(task, this.exposures(owner, Boolean(s.grounding)));
        s.task = {
          id: uid(),
          data: task,
          model: stamp,
          review,
          ...(grounding ? { grounding } : {}),
        };
        if (grounding)
          s.task.integrityHash = snapshotHash({ data: s.task.data, grounding });
        if (payload.targetQuestion) {
          s.targetQuestion = zhihuLinkSchema.parse(payload.targetQuestion);
        }
        s.exposures.push(s.task);
        s.stage = "independent";
        s.draft = "";
        s.draftState = null;
      }
      if (op === "evaluate") {
        const a = s.attempts.find((a) => a.id === pending.input.attemptId);
        if (!a || a.assessment) throw Error("原始答案已评估或不存在。");
        verifyFrozenTask(a.task, a.rubricVersion !== RUBRIC_VERSION);
        a.assessment =
          payload.structured === true
            ? evaluateStructuredChoices(
                a.task.data,
                a.stance,
                a.selectedOptionIds || [],
                a.assisted,
              )
            : evaluateEvidence(
                a.task.data,
                a.text,
                payload.judgment,
                a.assisted,
                a.learnerProse,
                Boolean(a.scaffoldOpened),
              );
        a.evaluatedBy = stamp;
        a.error = null;
        s.stage = "complete";
        if (a.assessment.eligible) {
          s.evidence.push({
            id: uid(),
            attemptId: a.id,
            kind: "Independent",
            at: this.now(),
            goal: s.plan!.goal,
          });
          s.recalls.push({
            id: uid(),
            sourceAttemptId: a.id,
            dueAt: this.now() + RECALL_INTERVAL,
            completedAt: null,
            activeSessionId: null,
          });
        }
        if (s.mode === "recall" && s.parentId) {
          const parent = this.get(owner, s.parentId),
            r = parent.recalls.find((r) => r.id === s.parentRecallId);
          if (r && !r.completedAt) {
            if (r.dueAt > this.now()) throw Error("还没到回访时间。");
            r.completedAt = this.now();
            if (a.assessment.eligible && !s.recallAssisted) {
              s.evidence.push({
                id: uid(),
                attemptId: a.id,
                kind: "Retained",
                at: this.now(),
                goal: s.plan!.goal,
              });
            } else parent.needsConsolidation = true;
            this.save(owner, parent);
          }
        }
      }
      s.pending = null;
      s.error = null;
      s.runs.push(stamp);
      this.save(owner, s);
      this.remember(
        owner,
        pending.requestId,
        hash({ action: op, id, input: pending.input }),
        { id },
      );
    });
  }
  fail(owner: string, id: string, token: string, error: string) {
    return this.transaction(() => {
      const s = this.get(owner, id);
      if (s.pending?.token !== token) return;
      s.pending = null;
      s.error = error;
      if (s.stage === "submitted") s.attempts.at(-1)!.error = error;
      this.save(owner, s);
    });
  }
}
