import type { Assessment } from "./learning";
export function assessmentSummary(
  result: Pick<Assessment, "verdict" | "checks">,
): string {
  if (result.verdict === "pass")
    return "本题的计算、比较、概念与适用边界均得到支持。";
  if (result.verdict === "undetermined")
    return "现有依据不足以确认独立达成，暂不新增独立证据；原始回答已保留。";
  if (result.checks[0]?.status === "needs_work")
    return "计算或市值比较还需修正。请按下方依据重新核对数值，再尝试新的情境。";
  return "还有概念、推理或适用边界需要巩固。请查看逐项依据，再尝试新的情境。";
}
