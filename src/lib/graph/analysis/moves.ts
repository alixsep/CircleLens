import { ME_NODE_ID } from "@/lib/graph/structure"

import { findEdge, getFitPercent, rankBy, toCapital } from "./context"
import { findBrokerMoves, findIntroductions } from "./pair-moves"
import {
  findAskMoves,
  findGiveMoves,
  findKeepMoves,
  findLetGoMoves,
  findReviveMoves,
} from "./tie-moves"
import {
  CATEGORY_STYLES,
  getMovePeople,
  MOVE_CATEGORIES,
  MOVE_CATEGORY,
  MOVE_FACT_LIMIT,
} from "./types"

import type { AnalysisContext, Tie } from "./context"
import type { MoveCandidate, MoveCategory, MoveFact, MoveView, PlannedMove } from "./types"

const FIND_MOVES: Record<MoveCategory, (context: AnalysisContext) => MoveCandidate[]> = {
  keep: findKeepMoves,
  invest: (context) => [...findGiveMoves(context), ...findAskMoves(context)],
  reach: (context) => [
    ...findReviveMoves(context),
    ...findIntroductions(context),
    ...findBrokerMoves(context),
  ],
  letGo: findLetGoMoves,
}

export function planMoves(
  context: AnalysisContext,
  count: number,
  takenIds: string[],
): PlannedMove[] {
  const personOf = ({ move }: MoveCandidate) => ({
    id: move.personId,
    label: context.nodeById.get(move.personId)?.label ?? "",
  })
  const pools = MOVE_CATEGORIES.map((category) =>
    rankBy(FIND_MOVES[category](context), ({ score }) => score, personOf),
  )
  const taken = new Set(takenIds)
  const moves: PlannedMove[] = []
  let progressed = true

  while (moves.length < count && progressed) {
    progressed = false

    for (const pool of pools) {
      const next = pool.find(({ move }) => getMovePeople(move).every((id) => !taken.has(id)))
      if (!next || moves.length >= count) continue

      moves.push(next.move)
      getMovePeople(next.move).forEach((id) => taken.add(id))
      progressed = true
    }
  }

  return moves
}

export function isPlayable(move: PlannedMove, context: AnalysisContext) {
  const knows = (fromId: string, toId: string) => findEdge(context, fromId, toId) !== undefined

  switch (move.kind) {
    case "introduce":
      return (
        knows(ME_NODE_ID, move.partnerId) &&
        knows(move.partnerId, move.personId) &&
        !knows(ME_NODE_ID, move.personId)
      )
    case "broker":
      return (
        knows(ME_NODE_ID, move.personId) &&
        knows(ME_NODE_ID, move.partnerId) &&
        !knows(move.personId, move.partnerId)
      )
    default:
      return knows(ME_NODE_ID, move.personId)
  }
}

function getContactFact(tie?: Tie): MoveFact {
  return tie?.daysSinceContact === undefined
    ? { key: "unlogged" }
    : { key: "quiet", value: tie.daysSinceContact }
}

function getBalanceFacts(tie?: Tie): MoveFact[] {
  if (!tie || tie.received === tie.given) return []

  return [{ key: tie.received > tie.given ? "theyValueYou" : "youValueThem" }]
}

function getStanceFacts(tie?: Tie): MoveFact[] {
  switch (tie?.stance) {
    case "cooperate":
      return [{ key: "reciprocated" }]
    case "forgive":
      return [{ key: "secondChance" }]
    default:
      return []
  }
}

function getFacts(move: PlannedMove, context: AnalysisContext): MoveFact[] {
  const tie = context.tieByPersonId.get(move.personId)
  const fit: MoveFact = { key: "fit", value: getFitPercent(context, move.personId) }

  switch (move.kind) {
    case "keep":
      return [
        { key: "worth", value: toCapital(tie?.value ?? 0) },
        getContactFact(tie),
        ...getStanceFacts(tie),
        ...(tie?.stranded.length
          ? [{ key: "onlyRoute" as const, value: tie.stranded.length }]
          : []),
      ]
    case "give":
    case "ask":
      return [fit, ...getBalanceFacts(tie), ...getStanceFacts(tie)]
    case "revive":
      return [fit, getContactFact(tie), ...getStanceFacts(tie)]
    case "letGo":
      return [fit, { key: tie?.stance === "withdraw" ? "coldTwice" : "negative" }]
    case "introduce":
      return [fit, { key: "via", value: context.nodeById.get(move.partnerId)?.label ?? "" }]
    case "broker":
      return [{ key: "separateCircles" }]
  }
}

function getChain(move: PlannedMove) {
  if (!("partnerId" in move)) return [ME_NODE_ID, move.personId]

  return move.kind === "broker"
    ? [move.personId, ME_NODE_ID, move.partnerId]
    : [ME_NODE_ID, move.partnerId, move.personId]
}

export function describeMove(move: PlannedMove, context: AnalysisContext): MoveView {
  const category = MOVE_CATEGORY[move.kind]
  const chain = getChain(move)
  const [, partnerId = ""] = getMovePeople(move)

  return {
    kind: move.kind,
    category,
    ...CATEGORY_STYLES[category],
    nodeIds: chain,
    edgeIds: chain.slice(1).flatMap((id, index) => findEdge(context, chain[index], id)?.id ?? []),
    person: context.nodeById.get(move.personId)?.label ?? "",
    partner: context.nodeById.get(partnerId)?.label ?? "",
    facts: getFacts(move, context).slice(0, MOVE_FACT_LIMIT),
  }
}
