import { analyzeLenses, describeMove, findRoutes, GOAL_METRICS, GOALS } from "@/lib/graph/analysis"
import {
  getDuePeople,
  getFollowUps,
  getPlanContext,
  getStreak,
  getWeekProgress,
} from "@/lib/graph/plan"
import { searchPeople } from "@/lib/graph/search"
import { getOppositeNodeId, ME_NODE_ID } from "@/lib/graph/structure"

import { findPerson, getFeelings, resolveTarget, toRef } from "./lookup"

import type { AgentMap } from "./lookup"
import type { ToolInput, ToolNameOf } from "./tools"
import type { Finding, Focus, MoveView, PlannedMove } from "@/lib/graph/analysis"
import type { Move } from "@/lib/graph/plan"
import type { GraphNode } from "@/lib/graph/structure"

export type Phrasebook = {
  move: (view: MoveView) => { title: string; why: string; advice: string }
  finding: (finding: Finding) => string
}

type Reading = { map: AgentMap; today: string; phrases: Phrasebook }
type Readers = { [N in ToolNameOf<"read">]: (input: ToolInput<N>, reading: Reading) => unknown }

function getContext({ map, today }: Reading) {
  return getPlanContext(map.plan, map, today)
}

function presentMoves(reading: Reading, moves: (PlannedMove | Move)[], focus?: Focus) {
  const context = getContext(reading)
  const refOf = (id: string) => toRef(findPerson(reading.map, id))

  return moves.map((move) => ({
    kind: move.kind,
    person: refOf(move.personId),
    ...("partnerId" in move && { partner: refOf(move.partnerId) }),
    ...reading.phrases.move(describeMove(move, context, focus)),
  }))
}

function getTagNames({ tags }: AgentMap, person: GraphNode) {
  return (person.tags ?? []).flatMap((id) => tags.find((tag) => tag.id === id)?.name ?? [])
}

function getEstimates(person: GraphNode) {
  return Object.fromEntries(GOALS.map((goal) => [goal, person[GOAL_METRICS[goal]]]))
}

function getTies({ edges }: AgentMap, personId: string) {
  return edges.flatMap((edge) => {
    const otherId = getOppositeNodeId(edge, personId)
    return otherId ? [{ otherId, edge }] : []
  })
}

function describeFocus(reading: Reading) {
  const { focus } = reading.map.plan
  if (!focus) return null

  const { goal, ...target } = focus
  const { ref } = resolveTarget(reading.map, "personId" in target ? target.personId : target.tagId)
  return { target: ref, goal }
}

export const READERS: Readers = {
  get_overview: (_, reading) => {
    const { map, today } = reading
    const { week } = map.plan

    return {
      today,
      user: toRef(findPerson(map, ME_NODE_ID)),
      people: map.nodes.length - 1,
      focus: describeFocus(reading),
      week: week && {
        start: week.start,
        ...getWeekProgress(week),
        streak: getStreak(map.plan),
        moves: presentMoves(reading, week.moves, map.plan.focus).map((move, index) => ({
          index,
          ...move,
          outcome: week.moves[index].outcome ?? null,
        })),
      },
      dueForContact: getDuePeople(map.nodes, today).map(({ person }) => ({
        ...toRef(person),
        lastContact: person.lastContact ?? null,
        everyDays: person.cadence,
      })),
      followUps: getFollowUps(map.nodes, today).map(({ person, metDaysAgo }) => ({
        ...toRef(person),
        metDaysAgo,
      })),
      tags: map.tags.map(({ id, name }) => ({ id, name })),
    }
  },

  list_people: (_, { map }) => {
    const strengthToUser = new Map(
      getTies(map, ME_NODE_ID).map(({ otherId, edge }) => [otherId, edge.type]),
    )

    return map.nodes
      .filter((person) => person.id !== ME_NODE_ID)
      .map((person) => ({
        ...toRef(person),
        tags: getTagNames(map, person),
        strengthToUser: strengthToUser.get(person.id) ?? null,
        lastContact: person.lastContact ?? null,
      }))
  },

  find_people: ({ query }, { map }) =>
    searchPeople(map.nodes, { replies: map.plan.replies, tags: map.tags }, query).map(
      ({ person, field, excerpt }) => ({
        ...toRef(person),
        matched: field,
        ...(excerpt && { excerpt: `${excerpt.before}${excerpt.match}${excerpt.after}` }),
      }),
    ),

  get_person: ({ personId }, { map }) => {
    const person = findPerson(map, personId)

    return {
      ...toRef(person),
      ...getEstimates(person),
      keepInTouchDays: person.cadence ?? null,
      lastContact: person.lastContact ?? null,
      followUp: person.followUp ?? null,
      note: person.note ?? "",
      phones: person.phones ?? [],
      emails: person.emails ?? [],
      handles: person.handles ?? [],
      tags: getTagNames(map, person),
      ties: getTies(map, person.id).map(({ otherId, edge }) => ({
        person: toRef(findPerson(map, otherId)),
        strength: edge.type,
        ...getFeelings(edge, person.id),
      })),
      contacts: map.plan.replies[person.id] ?? [],
    }
  },

  get_analysis: (_, reading) =>
    Object.fromEntries(
      analyzeLenses(getContext(reading)).map(({ kind, findings }) => [
        kind,
        findings.map(reading.phrases.finding),
      ]),
    ),

  get_routes: ({ targetId, goal }, reading) => {
    const { target, ref, goal: aim } = resolveTarget(reading.map, targetId, goal)
    const focus = { ...target, goal: aim }
    const routes = findRoutes(getContext(reading), focus)
    const nextMoves = presentMoves(
      reading,
      routes.map(({ next }) => next),
      focus,
    )

    return {
      target: ref,
      goal: aim,
      routes: routes.map(({ nodeIds }, index) => ({
        path: nodeIds.slice(1).map((id) => toRef(findPerson(reading.map, id))),
        next: nextMoves[index],
      })),
    }
  },
}
