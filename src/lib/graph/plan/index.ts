import { addDays, getDaysBetween } from "@/lib/date"
import {
  createAnalysisContext,
  getCapitalByGoal,
  getMovePeople,
  isFocusedOn,
  isPlayable,
  planMoves,
  REPLY_MEMORY,
  weighCapital,
} from "@/lib/graph/analysis"

import { applyMoveOutcome } from "./outcome"
import { PLAN_HISTORY_LIMIT, WEEK_DAYS } from "./schema"

import type { Network } from "./outcome"
import type { Contact, Move, Plan, Week, WeekRecord } from "./schema"
import type { CapitalByGoal, MoveOutcome } from "@/lib/graph/analysis"
import type { GraphNode } from "@/lib/graph/structure"

export * from "./schema"

export const FOLLOW_UP_DAYS = { after: 1, within: 7 } as const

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
    plan.focus,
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

function addContact(replies: Plan["replies"], personId: string, contact: Contact) {
  const log = [...(replies[personId] ?? []), contact]
    .sort((first, second) => first.date.localeCompare(second.date))
    .slice(-REPLY_MEMORY.count)

  return { ...replies, [personId]: log }
}

export function resolveMove<N extends GraphNode>(
  plan: Plan,
  network: Network<N>,
  index: number,
  outcome: MoveOutcome,
  today: string,
): (Network<N> & { plan: Plan }) | null {
  const { week } = plan
  const move = week?.moves[index]
  if (!week || !move || move.outcome) return null

  const moves = week.moves.map((candidate) =>
    candidate === move ? { ...candidate, outcome } : candidate,
  )
  const answered = move.kind !== "letGo" && move.kind !== "broker"
  const contact = { date: today, outcome, kind: move.kind }

  return {
    ...applyMoveOutcome(network, move, outcome, today),
    plan: {
      ...plan,
      week: { ...week, moves },
      replies: answered ? addContact(plan.replies, move.personId, contact) : plan.replies,
    },
  }
}

export function logContact<N extends GraphNode>(
  plan: Plan,
  nodes: N[],
  personId: string,
  contact: Contact,
) {
  return {
    nodes: nodes.map((node) =>
      node.id === personId
        ? {
            ...node,
            followUp: undefined,
            lastContact: (node.lastContact ?? "") < contact.date ? contact.date : node.lastContact,
          }
        : node,
    ),
    plan: { ...plan, replies: addContact(plan.replies, personId, contact) },
  }
}

export function forgetContact(plan: Plan, personId: string, contact: Contact): Plan {
  const log = (plan.replies[personId] ?? []).filter((candidate) => candidate !== contact)
  const others = Object.entries(plan.replies).filter(([id]) => id !== personId)

  return {
    ...plan,
    replies: Object.fromEntries(log.length ? [...others, [personId, log]] : others),
  }
}

export function reviseContact<N extends GraphNode>(
  plan: Plan,
  nodes: N[],
  personId: string,
  previous: Contact,
  next: Contact,
) {
  return logContact(forgetContact(plan, personId, previous), nodes, personId, next)
}

export function forgetTag(plan: Plan, tagId: string): Plan {
  return isFocusedOn(plan.focus, { tagId }) ? { ...plan, focus: undefined } : plan
}

export function forgetPerson(plan: Plan, personId: string): Plan {
  const { week, replies, focus } = plan
  const involves = (move: Move) => getMovePeople(move).includes(personId)
  const planned = week && (week.moves.some(involves) || week.skipped.includes(personId))
  const focused = isFocusedOn(focus, { personId })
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

export function getDuePeople<N extends GraphNode>(nodes: N[], today: string) {
  const due = nodes.flatMap((person) => {
    if (!person.cadence) return []

    const overdue = person.lastContact
      ? getDaysBetween(person.lastContact, today) - person.cadence
      : Infinity

    return overdue >= 0 ? [{ person, overdue }] : []
  })

  return due.sort(
    (first, second) =>
      second.overdue - first.overdue || first.person.label.localeCompare(second.person.label),
  )
}

export function getFollowUps<N extends GraphNode>(nodes: N[], today: string) {
  const followUps = nodes.flatMap((person) => {
    if (!person.followUp || person.followUp > today) return []

    const late = getDaysBetween(person.followUp, today)
    return late < FOLLOW_UP_DAYS.within ? [{ person, metDaysAgo: late + FOLLOW_UP_DAYS.after }] : []
  })

  return followUps.sort(
    (first, second) =>
      second.metDaysAgo - first.metDaysAgo || first.person.label.localeCompare(second.person.label),
  )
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
