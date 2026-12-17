import {
  AgentError,
  findOther,
  findPerson,
  findTie,
  resolveTarget,
  toRef,
} from "@/lib/agent/lookup"
import { toIsoDate } from "@/lib/date"
import { GOAL_METRICS, GOALS } from "@/lib/graph/analysis"
import { ME_NODE_ID } from "@/lib/graph/structure"
import { orNothing } from "@/lib/utils"
import { useGraphStore } from "@/store/use-graph-store"

import type { Touched } from "@/lib/agent/lookup"
import type { ToolInput, ToolNameOf } from "@/lib/agent/tools"
import type { DetailKind } from "@/lib/contacts"
import type { GraphNode } from "@/lib/graph/structure"

type Removal = { touched: Touched; remove: () => void }

type Writers = { [N in ToolNameOf<"write">]: (input: ToolInput<N>) => Touched }
type Removers = { [N in ToolNameOf<"remove">]: (input: ToolInput<N>) => Removal }

const DETAIL_KINDS = ["phones", "emails", "handles"] as const satisfies DetailKind[]

const graph = () => useGraphStore.getState()
const today = () => toIsoDate(new Date())

function touch(personId: string, otherId?: string): Touched {
  const map = graph()
  return {
    person: toRef(findPerson(map, personId)),
    ...(otherId && { other: toRef(findPerson(map, otherId)) }),
  }
}

function addTags(names: string[]) {
  return names.map((name) => {
    const id = graph().addTag(name)
    if (!id) throw new AgentError("The map already has as many tags as it can hold.")

    return id
  })
}

function getChanges({ name, keepInTouchDays, note, tags, ...input }: ToolInput<"update_person">) {
  const changes: Partial<Omit<GraphNode, "id">> = {
    ...(name !== undefined && { label: name }),
    ...(keepInTouchDays !== undefined && { cadence: keepInTouchDays ?? undefined }),
    ...(note !== undefined && { note: note.trim() || undefined }),
    ...(tags && { tags: orNothing(addTags(tags)) }),
  }

  for (const goal of GOALS) {
    const estimate = input[goal]
    if (estimate !== undefined) changes[GOAL_METRICS[goal]] = estimate
  }
  for (const kind of DETAIL_KINDS) {
    const details = input[kind]
    if (details) changes[kind] = orNothing(details)
  }

  return changes
}

function requireMove(index: number) {
  const move = graph().plan.week?.moves[index]
  if (!move) throw new AgentError(`This week has no move ${index}. Check get_overview.`)
  if (move.outcome) throw new AgentError("That move is already done.")

  return touch(move.personId, "partnerId" in move ? move.partnerId : undefined)
}

export const WRITERS: Writers = {
  add_person: ({ name, introducedById, met, contact, note, tags }) => {
    const viaId = introducedById ? findPerson(graph(), introducedById).id : ME_NODE_ID
    const tagIds = addTags(tags ?? [])
    const meeting = { name, detail: contact ?? "", viaId, tagIds, note: note ?? "", met }
    const personId = graph().meetPerson(meeting, today())
    if (!personId) throw new AgentError("The map is full.")

    return touch(personId)
  },

  update_person: (input) => {
    const { id } = findPerson(graph(), input.personId)
    graph().updateNode(id, getChanges(input))

    return touch(id)
  },

  connect_people: ({ personId, otherId, strength }) => {
    const touched = touch(personId, findOther(graph(), personId, otherId).id)
    if (!graph().addEdge(personId, otherId, strength)) {
      throw new AgentError("They're already connected. Use update_tie to change the tie.")
    }

    return touched
  },

  update_tie: ({ personId, otherId, strength, personFeels, otherFeels }) => {
    const { edge, touched } = findTie(graph(), personId, otherId)
    const forward = edge.source === personId
    const { updateEdge, updateEdgeLeverage } = graph()

    if (strength !== undefined) updateEdge(edge.id, strength)
    if (personFeels !== undefined) {
      updateEdgeLeverage(edge.id, forward ? "sourceToTarget" : "targetToSource", personFeels)
    }
    if (otherFeels !== undefined) {
      updateEdgeLeverage(edge.id, forward ? "targetToSource" : "sourceToTarget", otherFeels)
    }

    return touched
  },

  log_contact: ({ personId, outcome, date = today(), note }) => {
    const { id } = findPerson(graph(), personId)
    graph().logContact(id, { date, outcome, ...(note?.trim() && { note: note.trim() }) })

    return touch(id)
  },

  record_move: ({ move, outcome }) => {
    const touched = requireMove(move)
    if (!graph().completeMove(move, outcome, today())) {
      throw new AgentError("That move can't be recorded right now.")
    }

    return touched
  },

  skip_move: ({ move }) => {
    const touched = requireMove(move)
    if (!graph().skipMove(move, today())) {
      throw new AgentError("There's no other move to take its place.")
    }

    return touched
  },

  set_focus: ({ targetId, goal }) => {
    const { target, ref, goal: aim } = resolveTarget(graph(), targetId, goal)
    graph().setFocus({ ...target, goal: aim }, today())

    return { person: ref }
  },

  clear_focus: () => {
    const { focus } = graph().plan
    if (!focus) throw new AgentError("Nothing is in focus.")

    const { ref } = resolveTarget(graph(), "personId" in focus ? focus.personId : focus.tagId)
    graph().setFocus(undefined, today())

    return { person: ref }
  },
}

export const REMOVERS: Removers = {
  delete_person: ({ personId }) => {
    if (personId === ME_NODE_ID) throw new AgentError("The user can't be deleted.")

    const { id } = findPerson(graph(), personId)
    return { touched: touch(id), remove: () => graph().deleteNode(id) }
  },

  delete_tie: ({ personId, otherId }) => {
    const { edge, touched } = findTie(graph(), personId, otherId)
    return { touched, remove: () => graph().deleteEdge(edge.id) }
  },
}
