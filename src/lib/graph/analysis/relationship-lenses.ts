import { ME_NODE_ID } from "@/lib/graph/structure"

import { getFitPercent, rankBy } from "./context"
import { CONTACT_CADENCE_DAYS, LENS_FINDING_LIMIT } from "./types"

import type { AnalysisContext, Tie } from "./context"
import type { Finding } from "./types"

function pointAtTie(tie: Tie) {
  return { nodeIds: [ME_NODE_ID, tie.person.id], edgeIds: [tie.edge.id] }
}

export function findReciprocityGaps({ ties }: AnalysisContext): Finding[] {
  const uneven = ties.filter((tie) => tie.given !== tie.received)

  return rankBy(
    uneven,
    (tie) => Math.abs(tie.given - tie.received) + tie.fit,
    (tie) => tie.person,
  )
    .slice(0, LENS_FINDING_LIMIT)
    .map((tie) => ({
      message: tie.received > tie.given ? "reciprocityGap.credit" : "reciprocityGap.debt",
      ...pointAtTie(tie),
      values: { person: tie.person.label },
    }))
}

export function findDormantTies(context: AnalysisContext): Finding[] {
  const quiet = context.ties.filter((tie) => tie.overdue >= 1)

  return rankBy(
    quiet,
    (tie) => tie.fit * Math.min(tie.overdue, 3),
    (tie) => tie.person,
  )
    .slice(0, LENS_FINDING_LIMIT)
    .map((tie) => ({
      message: tie.daysSinceContact === undefined ? "dormantTie.unlogged" : "dormantTie.quiet",
      ...pointAtTie(tie),
      values: {
        person: tie.person.label,
        fit: getFitPercent(context, tie.person.id),
        days: tie.daysSinceContact ?? 0,
        cadence: CONTACT_CADENCE_DAYS[tie.edge.type],
      },
    }))
}
