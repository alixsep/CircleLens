import { getFitPercent, getPathFromSelf, rankBy } from "./context"
import { LENS_FINDING_LIMIT } from "./types"

import type { AnalysisContext } from "./context"
import type { Finding } from "./types"

export function findBridgeRisks(context: AnalysisContext): Finding[] {
  const { ties, fit } = context
  const gatekeepers = ties.filter((tie) => tie.stranded.length > 0)

  return rankBy(
    gatekeepers,
    (tie) => tie.value,
    (tie) => tie.person,
  )
    .slice(0, LENS_FINDING_LIMIT)
    .map((tie) => {
      const [dependent] = rankBy(
        tie.stranded,
        (person) => fit.get(person.id) ?? 0,
        (person) => person,
      )

      return {
        message: "bridgeRisk.found",
        ...getPathFromSelf(context, dependent.id),
        values: {
          person: tie.person.label,
          count: tie.stranded.length,
          dependent: dependent.label,
        },
      }
    })
}

export function findUncovered(context: AnalysisContext): Finding[] {
  const { people, fit, reach } = context
  const outside = people.filter((person) => !reach.has(person.id))

  return rankBy(
    outside,
    (person) => fit.get(person.id) ?? 0,
    (person) => person,
  )
    .slice(0, LENS_FINDING_LIMIT)
    .map((person) => ({
      message: "coverage.found",
      nodeIds: [person.id],
      edgeIds: [],
      values: { person: person.label, fit: getFitPercent(context, person.id) },
    }))
}
