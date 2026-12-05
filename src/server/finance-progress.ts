import type { Session } from "../domain/general";
import { reviewedUnits } from "./finance-pack";
import { financeDomains } from "../domains/finance/framework";

// Credit is based on the learner's words in the original frozen objective binding.
export function objectiveProgress(sessions: Session[]) {
  return financeDomains.map((domain) => ({
    ...domain,
    concepts: domain.concepts.map((concept) => ({
      id: concept.id,
      title: concept.title,
      units: concept.units.flatMap((id) => {
        const unit = reviewedUnits.find((n) => n.id === id);
        if (!unit) return [];
        const history = sessions.filter((s) => s.grounding?.node.id === id);
        const practised = history.some((s) =>
          Boolean(
            s.judgmentHistory?.length || s.turns.length || s.attempts.length,
          ),
        );
        return {
          id,
          title: unit.name,
          objectives: unit.objectives.map((o) => {
            const proofs = history
              .flatMap((s) =>
                s.attempts.flatMap((a) => {
                  const frozen = a.task.grounding?.node;
                  const bound = frozen?.bindings.find(
                    (b) => b.objectiveId === o.id,
                  );
                  const result = a.assessment?.criteria.find(
                    (c) => c.id === bound?.criterionId,
                  );
                  const original =
                    a.learnerProse ||
                    (!a.selectedOptionIds?.length &&
                    !a.selectedCheckpoints?.length
                      ? a.text
                      : "");
                  if (
                    !a.assessment?.eligible ||
                    a.assisted ||
                    a.scaffoldOpened ||
                    !result?.quote?.trim() ||
                    result.status !== "met" ||
                    !original.includes(result.quote) ||
                    frozen?.id !== id
                  )
                    return [];
                  return s.evidence
                    .filter((e) => e.attemptId === a.id)
                    .map((e) => ({
                      kind: e.kind,
                      at: e.at,
                      quote: result.quote,
                      sessionId: s.id,
                    }));
                }),
              )
              .sort((a, b) => b.at - a.at);
            const lastFailure = Math.max(
              0,
              ...history
                .filter((s) => s.mode === "recall")
                .flatMap((s) =>
                  s.attempts
                    .filter(
                      (a) =>
                        a.assessment &&
                        !a.assisted &&
                        !a.scaffoldOpened &&
                        !a.assessment.eligible &&
                        a.task.grounding?.node.bindings.some(
                          (b) =>
                            b.objectiveId === o.id &&
                            a.assessment!.criteria.some(
                              (c) =>
                                c.id === b.criterionId && c.status !== "met",
                            ),
                        ),
                    )
                    .map((a) => a.createdAt),
                ),
            );
            return {
              id: o.id,
              label: o.description,
              practised,
              proofs,
              needsReview:
                lastFailure > 0 && lastFailure >= (proofs[0]?.at || 0),
            };
          }),
        };
      }),
    })),
  }));
}
