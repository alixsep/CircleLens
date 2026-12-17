import { z } from "zod"

import { readDetail } from "@/lib/contacts"
import { addDays } from "@/lib/date"
import { orbit } from "@/lib/graph/placement"
import { CONTACT_NOTE_LENGTH, FOLLOW_UP_DAYS, logContact } from "@/lib/graph/plan"
import {
  createEdge,
  createNodeIds,
  GRAPH_SIZE_LIMITS,
  ME_NODE_ID,
  NODE_NOTE_LENGTH,
} from "@/lib/graph/structure"
import { keepKnownTags } from "@/lib/graph/tags"
import { readItem, writeItem } from "@/lib/storage"

import type { GraphRuntimeNode, Network } from "@/lib/graph/structure"

export type Meeting = {
  name: string
  detail: string
  viaId: string
  tagIds: string[]
  note: string
  met: boolean
}
type MeetingContext = Pick<Meeting, "viaId" | "tagIds">

const CONTEXT = { storageKey: "circlelens_meeting_context", ms: 6 * 60 * 60 * 1000 }
const ContextSchema = z.object({
  viaId: z.string(),
  tagIds: z.array(z.string()),
  at: z.number(),
})
const INTRODUCER_TIE = 2
const PLACEMENT_DISTANCE = 80

export function addMetPerson(network: Network, meeting: Meeting, today: string) {
  const { nodes, edges, plan, tags } = network
  const label = meeting.name.trim()
  const me = nodes.find((node) => node.id === ME_NODE_ID)
  if (!label || !me || nodes.length >= GRAPH_SIZE_LIMITS.nodes) return null

  const via = nodes.find((node) => node.id === meeting.viaId) ?? me
  const met = meeting.met || via === me
  const note = meeting.note.trim()
  const detail = readDetail(meeting.detail)
  const personTags = keepKnownTags(tags, meeting.tagIds)
  const neighbors = edges.filter((edge) => edge.source === via.id || edge.target === via.id)
  const { ids, nodeIdCounter } = createNodeIds(nodes, network.nodeIdCounter, 1)
  const person: GraphRuntimeNode = {
    id: ids[0],
    label,
    W: 0,
    S: 0,
    R: 0,
    ...(detail && { [detail.kind]: [detail.value] }),
    ...(personTags.length > 0 && { tags: personTags }),
    ...(!met && note && { note: note.slice(0, NODE_NOTE_LENGTH) }),
    ...orbit(via, PLACEMENT_DISTANCE, neighbors.length),
    vx: 0,
    vy: 0,
  }

  const ties = [...edges]
  if (met) ties.push(createEdge(ties, ME_NODE_ID, person.id, 1))
  if (via !== me) ties.push(createEdge(ties, via.id, person.id, INTRODUCER_TIE))

  if (!met)
    return { personId: person.id, nodeIdCounter, edges: ties, plan, nodes: [...nodes, person] }

  const logged = logContact(plan, [person], person.id, {
    date: today,
    outcome: "neutral",
    ...(note && { note: note.slice(0, CONTACT_NOTE_LENGTH) }),
  })
  const followUp = addDays(today, FOLLOW_UP_DAYS.after)

  return {
    personId: person.id,
    nodeIdCounter,
    edges: ties,
    plan: logged.plan,
    nodes: [...nodes, ...logged.nodes.map((node) => ({ ...node, followUp }))],
  }
}

export function readMeetingContext(storage: Storage, now: number): MeetingContext | null {
  try {
    const saved = ContextSchema.parse(JSON.parse(readItem(storage, CONTEXT.storageKey) ?? ""))
    return now - saved.at < CONTEXT.ms ? { viaId: saved.viaId, tagIds: saved.tagIds } : null
  } catch {
    return null
  }
}

export function saveMeetingContext(storage: Storage, context: MeetingContext, now: number) {
  writeItem(storage, CONTEXT.storageKey, JSON.stringify({ ...context, at: now }))
}
