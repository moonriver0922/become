export function cancellationOutcome(
  stage: string | undefined,
  status: string | undefined,
): "cancelled" | "completed" | "unconfirmed" {
  if (stage === "completed" && status === "done") return "completed";
  return stage === "submitted" && status === "pending"
    ? "cancelled"
    : "unconfirmed";
}
