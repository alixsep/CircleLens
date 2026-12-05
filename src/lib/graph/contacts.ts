import { contactKeys, mergeDetails } from "@/lib/contacts"
import { fold } from "@/lib/graph/search"
import {
  createEdge,
  createNodeIds,
  GRAPH_SIZE_LIMITS,
  ME_NODE_ID,
  NODE_NOTE_LENGTH,
} from "@/lib/graph/structure"

import type { ContactCard } from "@/lib/contacts"
import type { GraphEdge, GraphNode, GraphRuntimeNode } from "@/lib/graph/structure"

export type ContactMatch = { card: ContactCard; personId?: string }

type Network = { nodeIdCounter: number; nodes: GraphRuntimeNode[]; edges: GraphEdge[] }

const orNothing = (values: string[]) => (values.length ? values : undefined)

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))
const PLACEMENT_SPACING = 90

export function getImportCapacity(nodes: GraphNode[]) {
  return Math.max(0, GRAPH_SIZE_LIMITS.nodes - nodes.length)
}

export function matchContacts(people: GraphNode[], cards: ContactCard[]): ContactMatch[] {
  const byKey = new Map<string, string>()
  const byName = new Map<string, string[]>()

  for (const person of people) {
    const keys = contactKeys(person)
    for (const key of keys) if (!byKey.has(key)) byKey.set(key, person.id)

    if (keys.length === 0) {
      const name = fold(person.label)
      byName.set(name, [...(byName.get(name) ?? []), person.id])
    }
  }

  return cards.map((card) => {
    const linked = contactKeys(card).flatMap((key) => byKey.get(key) ?? [])
    const named = byName.get(fold(card.name)) ?? []

    return { card, personId: linked[0] ?? (named.length === 1 ? named[0] : undefined) }
  })
}

function placeAround(center: { x: number; y: number }, nodes: GraphRuntimeNode[]) {
  const reach = Math.max(0, ...nodes.map(({ x, y }) => Math.hypot(x - center.x, y - center.y)))
  const start = reach + PLACEMENT_SPACING

  return (index: number) => {
    const radius = Math.sqrt(start ** 2 + index * PLACEMENT_SPACING ** 2)
    const angle = index * GOLDEN_ANGLE

    return { x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) }
  }
}

function fillDetails(node: GraphRuntimeNode, cards: ContactCard[]) {
  const incoming = (kind: "phones" | "emails") => cards.flatMap((card) => card[kind])
  const phones = mergeDetails(node.phones, incoming("phones"))
  const emails = mergeDetails(node.emails, incoming("emails"))
  const unchanged =
    phones.length === (node.phones?.length ?? 0) && emails.length === (node.emails?.length ?? 0)

  return unchanged ? node : { ...node, phones: orNothing(phones), emails: orNothing(emails) }
}

export function addContacts(
  { nodeIdCounter, nodes, edges }: Network,
  matches: ContactMatch[],
  chosen: ContactCard[],
) {
  const updated = nodes.map((node) =>
    fillDetails(
      node,
      matches.flatMap(({ card, personId }) => (personId === node.id ? card : [])),
    ),
  )

  const fresh = chosen.slice(0, getImportCapacity(nodes))
  const ids = createNodeIds(nodes, nodeIdCounter, fresh.length)
  const me = nodes.find((node) => node.id === ME_NODE_ID) ?? { x: 0, y: 0 }
  const place = placeAround(me, nodes)
  const added: GraphRuntimeNode[] = fresh.map(({ name, phones, emails, note }, index) => ({
    id: ids.ids[index],
    label: name,
    W: 0,
    S: 0,
    R: 0,
    note: note?.slice(0, NODE_NOTE_LENGTH),
    phones: orNothing(phones),
    emails: orNothing(emails),
    ...place(index),
    vx: 0,
    vy: 0,
  }))

  const ties = [...edges]
  for (const node of added) ties.push(createEdge(ties, ME_NODE_ID, node.id, 1))

  return {
    nodeIdCounter: ids.nodeIdCounter,
    nodes: [...updated, ...added],
    edges: ties,
    changed: added.length > 0 || updated.some((node, index) => node !== nodes[index]),
  }
}
