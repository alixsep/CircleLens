import { ME_NODE_ID } from "@/lib/graph/structure"

import { getFitPercent, getPathFromSelf, rankBy } from "./context"
import { LENS_FINDING_LIMIT } from "./types"

import type { AnalysisContext } from "./context"
import type { Finding } from "./types"

export function findGoalFits(context: AnalysisContext): Finding[] {
  const { people, fit, nodeById, reach, tieByPersonId } = context
  const candidates = people.filter((person) => (fit.get(person.id) ?? 0) > 0)

  return rankBy(
    candidates,
    (person) => fit.get(person.id) ?? 0,
    (person) => person,
  )
    .slice(0, LENS_FINDING_LIMIT)
    .map((person) => {
      const values = { person: person.label, fit: getFitPercent(context, person.id) }
      const tie = tieByPersonId.get(person.id)

      if (tie)
        return {
          message: "goalFit.direct",
          nodeIds: [ME_NODE_ID, person.id],
          edgeIds: [tie.edge.id],
          values: { ...values, strength: tie.edge.type },
        }

      const path = getPathFromSelf(context, person.id)
      if (!reach.has(person.id)) return { message: "goalFit.unreachable", ...path, values }

      const intermediary = nodeById.get(path.nodeIds[1])?.label ?? ""
      return { message: "goalFit.indirect", ...path, values: { ...values, intermediary } }
    })
}

export function findWarmPaths(context: AnalysisContext): Finding[] {
  const { people, fit, reach, nodeById, tieByPersonId } = context
  const distant = people.filter(
    (person) =>
      reach.has(person.id) && !tieByPersonId.has(person.id) && (fit.get(person.id) ?? 0) > 0,
  )

  return rankBy(
    distant,
    (person) => (fit.get(person.id) ?? 0) * (reach.get(person.id) ?? 0),
    (person) => person,
  )
    .slice(0, LENS_FINDING_LIMIT)
    .map((person) => {
      const path = getPathFromSelf(context, person.id)

      return {
        message: "warmPath.found",
        ...path,
        values: {
          person: person.label,
          fit: getFitPercent(context, person.id),
          intermediary: nodeById.get(path.nodeIds[1])?.label ?? "",
        },
      }
    })
}
