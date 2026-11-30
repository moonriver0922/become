import { z } from "zod";
import type { SourceQuestion } from "../content/pilot";
import type { Answer, Assessment } from "./learning";
import type { publicTask } from "./learning";
export const AnswerSchema = z
  .object({
    marketA: z.number().finite().nonnegative().nullable(),
    marketB: z.number().finite().nonnegative().nullable(),
    larger: z.enum(["A", "B", "equal", "unknown"]),
    priceOnly: z.enum(["A", "B", "equal", "unknown"]),
    explanation: z.string().trim().min(1).max(6000),
  })
  .strict();
const criterion = z
  .object({
    status: z.enum(["met", "needs_work", "undetermined"]),
    quote: z.string().max(1000),
    note: z.string().max(1500),
  })
  .strict();
export const JudgmentSchema = z
  .object({
    concept: criterion,
    reasoning: criterion,
    limits: criterion,
    expression: z.string().max(1000),
    summary: z.string().max(1500),
  })
  .strict();
export type Session = {
  id: string;
  interest: string;
  stage: "diagnostic" | "guided" | "independent" | "submitted" | "completed";
  createdAt: number;
  diagnosis: string;
  diagnosisDraft?: string;
  assistance?: { taskId: string; at: number; type: string }[];
  coach?: { id: string; question: string; reply?: string; at: number }[];
  guidedAnswer?: Answer;
  guidedHistory: { answer: Answer; at: number }[];
  practiced: boolean;
  taskId?: string;
  assisted: boolean;
  draft: Partial<Answer>;
  attemptId?: string;
  mode: "practice" | "recall";
  recallAssisted?: boolean;
  recallId?: string;
  revisions?: Record<string, string>;
  contributions?: Record<
    string,
    {
      text: string;
      exportedAt?: number;
      sourceSnapshot?: SourceQuestion;
      matchReady: boolean;
    }
  >;
};
export type Attempt = {
  id: string;
  sessionId: string;
  taskId: string;
  answer: Answer;
  assisted: boolean;
  createdAt: number;
  rubricVersion: string;
  contentVersion: string;
  status: string;
  error: string | null;
  assessment: Assessment | null;
  model: string | null;
};
export type Evidence = {
  id: string;
  sessionId: string;
  attemptId: string | null;
  kind: "Guided" | "Independent" | "Retained";
  at: number;
  capability: string;
  rubricVersion: string;
  contentVersion: string;
};
export type Recall = {
  id: string;
  sessionId: string;
  sourceAttemptId: string;
  dueAt: number;
  completedAt: number | null;
  activeSessionId: string | null;
};
export type Snapshot = {
  sessions: (Session & { task: ReturnType<typeof publicTask> | null })[];
  attempts: Attempt[];
  evidence: Evidence[];
  recalls: Recall[];
  needsConsolidation: boolean;
  usage: number;
  serverTime: number;
};
export const CAPABILITY =
  "在同币种、单一股类的虚构例子中计算并比较市值，识别缺失条件与估值边界。";
