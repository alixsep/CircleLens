import { addDays, getDaysBetween } from "@/lib/date"
import {
  createAnalysisContext,
  getCapitalByGoal,
  getMovePeople,
  isPlayable,
  planMoves,
  REPLY_MEMORY,
  weighCapital,
} from "@/lib/graph/analysis"

import { applyMoveOutcome, revertMoveOutcome } from "./outcome"
import { PLAN_HISTORY_LIMIT, WEEK_DAYS } from "./schema"

import type { Network } from "./outcome"
import type { Move, Plan, Week, WeekRecord } from "./schema"
import type { CapitalByGoal, MoveOutcome } from "@/lib/graph/analysis"
import type { GraphNode } from "@/lib/graph/structure"

export type { Network } from "./outcome"
export * from "./schema"

export type Resolution<N extends GraphNode = GraphNode> = Network<N> & {
  plan: Plan
  move: Move
  before: Network<N> & Pick<Plan, "replies">
}

export function getPlanContext(plan: Plan, { nodes, edges }: Network, date: string) {
  return createAnalysisContext(nodes, edges, plan.weights, date, plan.replies)
}

export function getWeekProgress({ moves }: Pick<Week, "moves">) {
  return { done: moves.filter((move) => move.outcome).length, total: moves.length }
}

type Progress = ReturnType<typeof getWeekProgress>

function isComplete({ done, total }: Progress) {
  return total > 0 && done === total
}

function isMissed({ done, total }: Progress) {
  return done < total
}

function isFinished({ week }: Plan) {
  return week !== undefined && isComplete(getWeekProgress(week))
}

function openWeek(start: string, capital: CapitalByGoal): Week {
  return { start, capital, moves: [], skipped: [] }
}

function closeElapsedWeeks(
  { week, movesPerWeek }: Plan & { week: Week },
  count: number,
  capital: CapitalByGoal,
): WeekRecord[] {
  const first = Math.max(0, count - PLAN_HISTORY_LIMIT)

  return Array.from({ length: count - first }, (_, offset) => {
    const index = first + offset

    return {
      start: addDays(week.start, index * WEEK_DAYS),
      capital,
      ...(index === 0 ? getWeekProgress(week) : { done: 0, total: movesPerWeek }),
    }
  })
}

function advanceWeek(plan: Plan, network: Network, today: string): Plan {
  const { week } = plan
  const elapsedWeeks = week ? Math.floor(getDaysBetween(week.start, today) / WEEK_DAYS) : 0
  if (week && elapsedWeeks === 0) return plan

  const capital = getCapitalByGoal(getPlanContext(plan, network, today))
  if (!week) return { ...plan, week: openWeek(today, capital) }

  return {
    ...plan,
    week: openWeek(addDays(week.start, elapsedWeeks * WEEK_DAYS), capital),
    history: [
      ...plan.history,
      ...closeElapsedWeeks({ ...plan, week }, elapsedWeeks, capital),
    ].slice(-PLAN_HISTORY_LIMIT),
  }
}

function fillWeek(plan: Plan, network: Network, today: string): Plan {
  const { week, movesPerWeek } = plan
  if (!week || week.moves.length >= movesPerWeek) return plan

  const added = planMoves(
    getPlanContext(plan, network, today),
    movesPerWeek - week.moves.length,
    [...week.moves.flatMap(getMovePeople), ...week.skipped],
    plan.focus?.personId,
  )

  return added.length === 0
    ? plan
    : { ...plan, week: { ...week, moves: [...week.moves, ...added] } }
}

function dropUnplayableMoves(plan: Plan, network: Network, today: string): Plan {
  const { week } = plan
  if (!week) return plan

  const context = getPlanContext(plan, network, today)
  const moves = week.moves.filter((move) => move.outcome || isPlayable(move, context))

  return moves.length === week.moves.length ? plan : { ...plan, week: { ...week, moves } }
}

export function syncPlan(plan: Plan, network: Network, today: string) {
  const advanced = advanceWeek(plan, network, today)
  if (isFinished(advanced)) return advanced

  return fillWeek(dropUnplayableMoves(advanced, network, today), network, today)
}

export function replanWeek(plan: Plan, network: Network, today: string) {
  const { week } = plan
  if (!week) return syncPlan(plan, network, today)

  const completed = week.moves.filter((move) => move.outcome)

  return fillWeek({ ...plan, week: { ...week, moves: completed } }, network, today)
}

export function revisePlan(
  plan: Plan,
  network: Network,
  changes: Partial<Pick<Plan, "weights" | "focus">>,
  today: string,
) {
  const revised = { ...plan, ...changes }

  return isFinished(revised) ? revised : replanWeek(revised, network, today)
}

export function skipMove(plan: Plan, network: Network, index: number, today: string) {
  const { week } = plan
  const move = week?.moves[index]
  if (!week || !move || move.outcome) return plan

  const skippedWeek = {
    ...week,
    moves: week.moves.filter((candidate) => candidate !== move),
    skipped: [...week.skipped, ...getMovePeople(move)],
  }

  const swapped = fillWeek({ ...plan, week: skippedWeek }, network, today)
  const replaced = (swapped.week?.moves.length ?? 0) >= week.moves.length

  return replaced || move.kind === "letGo" ? swapped : plan
}

function recordReply(
  replies: Plan["replies"],
  move: Move,
  outcome: MoveOutcome,
  date: string,
): Plan["replies"] {
  if (move.kind === "letGo" || move.kind === "broker") return replies

  const { personId } = move

  return {
    ...replies,
    [personId]: [...(replies[personId] ?? []), { date, outcome }].slice(-REPLY_MEMORY.count),
  }
}

export function resolveMove<N extends GraphNode>(
  plan: Plan,
  network: Network<N>,
  index: number,
  outcome: MoveOutcome,
  today: string,
): Resolution<N> | null {
  const { week } = plan
  const move = week?.moves[index]
  if (!week || !move || move.outcome) return null

  const moves = week.moves.map((candidate) =>
    candidate === move ? { ...candidate, outcome } : candidate,
  )

  return {
    ...applyMoveOutcome(network, move, outcome, today),
    plan: {
      ...plan,
      week: { ...week, moves },
      replies: recordReply(plan.replies, move, outcome, today),
    },
    move,
    before: { nodes: network.nodes, edges: network.edges, replies: plan.replies },
  }
}

export function revertMove<N extends GraphNode>(
  plan: Plan,
  network: Network<N>,
  { move, before, nodes, edges }: Resolution<N>,
) {
  const { week } = plan
  const index =
    week?.moves.findIndex(
      (candidate) =>
        candidate.outcome && candidate.kind === move.kind && candidate.personId === move.personId,
    ) ?? -1
  if (!week || index === -1 || network.nodes !== nodes || network.edges !== edges) return null

  return {
    ...revertMoveOutcome(network, before),
    plan: {
      ...plan,
      week: {
        ...week,
        moves: week.moves.map((candidate, at) => (at === index ? move : candidate)),
      },
      replies: before.replies,
    },
  }
}

export function forgetPerson(plan: Plan, personId: string): Plan {
  const { week, replies, focus } = plan
  const involves = (move: Move) => getMovePeople(move).includes(personId)
  const planned = week && (week.moves.some(involves) || week.skipped.includes(personId))
  const focused = focus?.personId === personId
  if (!planned && !focused && !(personId in replies)) return plan

  return {
    ...plan,
    focus: focused ? undefined : focus,
    replies: Object.fromEntries(Object.entries(replies).filter(([id]) => id !== personId)),
    week: week && {
      ...week,
      moves: week.moves.filter((move) => !involves(move)),
      skipped: week.skipped.filter((id) => id !== personId),
    },
  }
}

export function getStreak({ week, history }: Plan) {
  if (!week) return 0

  let streak = isComplete(getWeekProgress(week)) ? 1 : 0
  let nextStart = week.start

  for (const record of [...history].reverse()) {
    if (isMissed(record) || addDays(record.start, WEEK_DAYS) !== nextStart) break

    streak += isComplete(record) ? 1 : 0
    nextStart = record.start
  }

  return streak
}

export function getCapitalTrend({ history, weights }: Plan, capital: number, length: number) {
  const recent = history.slice(Math.max(0, history.length - length + 1))

  return [...recent.map((record) => weighCapital(record.capital, weights)), capital]
}
