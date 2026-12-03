import { getReachThrough, rankBy } from "./context"
import { isEngaged } from "./strategy"
import { ANALYSIS_THRESHOLDS } from "./types"

import type { AnalysisContext } from "./context"
import type { MoveCandidate } from "./types"

export function findIntroductions(context: AnalysisContext): MoveCandidate[] {
  const { people, fit, adjacency, tieByPersonId } = context

  return people.flatMap((person) => {
    const personFit = fit.get(person.id) ?? 0
    if (tieByPersonId.has(person.id) || personFit < ANALYSIS_THRESHOLDS.highFit) return []

    const introducers = (adjacency.get(person.id) ?? []).flatMap(({ nodeId, edge }) => {
      const tie = tieByPersonId.get(nodeId)
      if (!tie || !isEngaged(tie)) return []

      return { tie, reach: getReachThrough(context, nodeId, { nodeId: person.id, edge }) }
    })
    const [best] = rankBy(
      introducers,
      ({ reach }) => reach,
      ({ tie }) => tie.person,
    )
    if (!best) return []

    return {
      move: { kind: "introduce", personId: person.id, partnerId: best.tie.person.id },
      score: personFit * Math.min(1, 2 * best.reach),
    }
  })
}

export function findBrokerMoves({ ties, circleOf }: AnalysisContext): MoveCandidate[] {
  const trusted = rankBy(
    ties.filter((tie) => isEngaged(tie) && tie.edge.type >= ANALYSIS_THRESHOLDS.closeTie),
    (tie) => tie.fit,
    (tie) => tie.person,
  )

  return trusted.flatMap((first, index) =>
    trusted
      .slice(index + 1)
      .filter((second) => circleOf.get(first.person.id) !== circleOf.get(second.person.id))
      .map((second) => ({
        move: { kind: "broker", personId: first.person.id, partnerId: second.person.id },
        score: (((first.fit + second.fit) / 2) * Math.min(first.edge.type, second.edge.type)) / 5,
      })),
  )
}
