import { getFocusTargets, getStrongestGoal } from "@/lib/graph/analysis"
import { edgeConnectsNodes, ME_NODE_ID } from "@/lib/graph/structure"

import type { FocusTarget, Goal } from "@/lib/graph/analysis"
import type { Plan } from "@/lib/graph/plan"
import type { GraphEdge, GraphNode } from "@/lib/graph/structure"
import type { Tag } from "@/lib/graph/tags"

export type AgentMap = { nodes: GraphNode[]; edges: GraphEdge[]; plan: Plan; tags: Tag[] }
export type Ref = { id: string; name: string }
export type Touched = { person: Ref; other?: Ref }

export class AgentError extends Error {}

export function toRef({ id, label }: GraphNode): Ref {
  return { id, name: label }
}

export function findPerson({ nodes }: Pick<AgentMap, "nodes">, id: string) {
  const person = nodes.find((node) => node.id === id)
  if (!person) throw new AgentError(`Nobody has the id ${id}. Look them up with find_people.`)

  return person
}

export function findOther(map: Pick<AgentMap, "nodes">, personId: string, otherId: string) {
  if (personId === otherId) throw new AgentError("Pick two different people.")

  return findPerson(map, otherId)
}

export function findTie(map: Pick<AgentMap, "nodes" | "edges">, personId: string, otherId: string) {
  const person = findPerson(map, personId)
  const other = findOther(map, personId, otherId)
  const edge = map.edges.find((candidate) => edgeConnectsNodes(candidate, person.id, other.id))
  if (!edge) throw new AgentError(`${person.label} and ${other.label} aren't connected.`)

  return { edge, touched: { person: toRef(person), other: toRef(other) } }
}

export function getFeelings({ source, leverage }: GraphEdge, personId: string) {
  const forward = source === personId

  return {
    personFeels: forward ? leverage.sourceToTarget : leverage.targetToSource,
    otherFeels: forward ? leverage.targetToSource : leverage.sourceToTarget,
  }
}

export function resolveTarget(
  map: Pick<AgentMap, "nodes" | "tags">,
  targetId: string,
  goal?: Goal,
) {
  if (targetId === ME_NODE_ID) throw new AgentError("The user can't be their own target.")

  const tag = map.tags.find(({ id }) => id === targetId)
  const ref = tag ? { id: tag.id, name: tag.name } : toRef(findPerson(map, targetId))
  const target: FocusTarget = tag ? { tagId: tag.id } : { personId: ref.id }

  return { target, ref, goal: goal ?? getStrongestGoal(getFocusTargets(map.nodes, target)) }
}
