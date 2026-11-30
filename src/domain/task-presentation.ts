import { z } from "zod";
export const tableSchema = z
  .object({
    caption: z.string().max(150),
    columns: z.array(z.string().min(1).max(100)).min(2).max(6),
    rows: z
      .array(z.array(z.string().max(500)).min(2).max(6))
      .min(1)
      .max(20),
  })
  .strict();
export const answerFieldSchema = z
  .object({
    id: z.string().regex(/^[a-z][a-z0-9_]{0,39}$/),
    label: z.string().min(1).max(100),
    kind: z.enum(["number", "text", "choice"]),
    unit: z.string().max(30),
    options: z.array(z.string().min(1).max(100)).max(8),
  })
  .strict();
export type AnswerField = z.infer<typeof answerFieldSchema>;
export type TaskTable = z.infer<typeof tableSchema>;
export function validatePresentation(task: {
  tables?: TaskTable[];
  answerFields?: AnswerField[];
  reference?: string;
}) {
  if (
    (task.tables || []).some((t) => duplicatesReference(t, task.reference)) ||
    (task.answerFields || []).some((f) =>
      duplicatesReference(f, task.reference),
    )
  )
    throw Error("公开材料重复了私有参考，请重新生成。");
  for (const table of task.tables || [])
    if (table.rows.some((r) => r.length !== table.columns.length))
      throw Error("表格列数不完整，请重新生成。");
  const fields = task.answerFields || [];
  if (
    new Set(fields.map((f) => f.id)).size !== fields.length ||
    new Set(fields.map((f) => f.label)).size !== fields.length ||
    fields.some(
      (f) =>
        ["constructor", "prototype", "__proto__"].includes(f.id) ||
        (f.kind === "choice" && f.options.length < 2),
    )
  )
    throw Error("填写项不完整，请重新生成。");
}
export function composeAnswer(
  fields: AnswerField[],
  values: Record<string, string>,
  reasoning: string,
) {
  return [
    fields
      .filter((f) => values[f.id]?.trim())
      .map(
        (f) =>
          `${f.label}：${values[f.id].trim()}${f.unit ? " " + f.unit : ""}`,
      )
      .join("\n"),
    reasoning.trim(),
  ]
    .filter(Boolean)
    .join("\n\n");
}
export type AnswerDraft = { values: Record<string, string>; reasoning: string };
export const answerDraftSchema = z
  .object({
    values: z.record(
      z.string().regex(/^[a-z][a-z0-9_]{0,39}$/),
      z.string().max(300),
    ),
    reasoning: z.string().max(16000),
  })
  .strict();
export function parseAnswer(_fields: AnswerField[], text: string): AnswerDraft {
  return { values: {}, reasoning: text };
}
export function restoreDraft(
  fields: AnswerField[],
  state: unknown,
  fallback: string,
): AnswerDraft {
  if (state) {
    const parsed = answerDraftSchema.parse(state);
    if (
      Object.keys(parsed.values).some((id) => !fields.some((f) => f.id === id))
    )
      throw Error("填写项已变化，请重新打开当前任务。");
    return parsed;
  }
  return parseAnswer(fields, fallback);
}
export function readDraftCache(
  fields: AnswerField[],
  raw: string | null,
  fallback: AnswerDraft,
): AnswerDraft {
  if (raw === null) return fallback;
  try {
    const saved = JSON.parse(raw);
    if (saved.version === 2)
      return restoreDraft(
        fields,
        { values: saved.values, reasoning: saved.reasoning },
        "",
      );
  } catch {}
  return parseAnswer(fields, raw);
}
function collectStrings(value: unknown): string {
  return typeof value === "string"
    ? value
    : Array.isArray(value)
      ? value.map(collectStrings).join("\n")
      : value && typeof value === "object"
        ? Object.values(value).map(collectStrings).join("\n")
        : "";
}
const canonical = (value: string) => value.normalize("NFKC").replace(/\s/g, "");
function duplicatesReference(value: unknown, reference?: string) {
  const secret = canonical(reference || "");
  return (
    secret.length >= 12 &&
    canonical(
      typeof value === "string" ? value : collectStrings(value),
    ).includes(secret)
  );
}
export function safePresentation(task: {
  tables?: TaskTable[];
  answerFields?: AnswerField[];
  reference?: string;
}) {
  return {
    tables: (task.tables || []).filter(
      (t) => !duplicatesReference(t, task.reference),
    ),
    answerFields: (task.answerFields || []).filter(
      (f) => !duplicatesReference(f, task.reference),
    ),
  };
}
export function hasNumericalMaterial(task: {
  material?: string;
  tables?: TaskTable[];
}) {
  return (
    /\d/.test(task.material || "") ||
    (task.tables || []).some((t) =>
      t.rows.some((r) => r.some((cell) => /\d/.test(cell))),
    )
  );
}
export function materialSegments(material: string) {
  const segments = material
    .split(/[；;\n]+/u)
    .map((s) => s.trim())
    .filter(Boolean);
  return segments.length >= 3 &&
    segments.filter((s) => /\d/.test(s)).length >= 2
    ? segments
    : [material];
}
export function calculate(input: string) {
  const source = input
    .normalize("NFKC")
    .replaceAll("×", "*")
    .replaceAll("÷", "/")
    .replaceAll("−", "-")
    .replace(/\s/g, "");
  if (!source || source.length > 200) throw Error("请输入简短的四则运算。");
  let at = 0;
  const fail = () => {
    throw Error("请检查算式，仅支持数字、括号和四则运算。");
  };
  function atom(): number {
    if (source[at] === "+") {
      at++;
      return atom();
    }
    if (source[at] === "-") {
      at++;
      return -atom();
    }
    if (source[at] === "(") {
      at++;
      const value = expression();
      if (source[at++] !== ")") return fail();
      return value;
    }
    const match = /^(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d*)?|\.\d+)/.exec(
      source.slice(at),
    );
    if (!match) return fail();
    at += match[0].length;
    return Number(match[0].replaceAll(",", ""));
  }
  function term() {
    let value = atom();
    while (source[at] === "*" || source[at] === "/") {
      const op = source[at++],
        right = atom();
      if (op === "/" && right === 0) throw Error("不能除以零。");
      value = op === "*" ? value * right : value / right;
    }
    return value;
  }
  function expression() {
    let value = term();
    while (source[at] === "+" || source[at] === "-") {
      const op = source[at++],
        right = term();
      value = op === "+" ? value + right : value - right;
    }
    return value;
  }
  const value = expression();
  if (at !== source.length || !Number.isFinite(value)) return fail();
  return Number(value.toPrecision(12));
}
