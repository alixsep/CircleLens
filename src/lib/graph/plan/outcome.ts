import { createEdge, edgeConnectsNodes, LEVERAGE_RANGE, ME_NODE_ID } from "@/lib/graph/structure"

import type { Move } from "./schema"
import type { MoveOutcome } from "@/lib/graph/analysis"
import type { GraphEdge, GraphNode } from "@/lib/graph/structure"

export type Network<N extends GraphNode = GraphNode> = { nodes: N[]; edges: GraphEdge[] }

const FEELING_SHIFT: Record<MoveOutcome, number> = { warm: 1, neutral: 0, cold: -1 }

function touch<N extends GraphNode>(nodes: N[], personIds: string[], today: string) {
  return nodes.map((node) => (personIds.includes(node.id) ? { ...node, lastContact: today } : node))
}

function connect(edges: GraphEdge[], source: string, target: string) {
  return edges.some((edge) => edgeConnectsNodes(edge, source, target))
    ? edges
    : [...edges, createEdge(edges, source, target, 1)]
}

function updateTie(edges: GraphEdge[], personId: string, update: (edge: GraphEdge) => GraphEdge) {
  return edges.map((edge) => (edgeConnectsNodes(edge, ME_NODE_ID, personId) ? update(edge) : edge))
}

function shiftFeeling(edges: GraphEdge[], personId: string, fromId: string, shift: number) {
  return updateTie(edges, personId, (edge) => {
    const direction = edge.source === fromId ? "sourceToTarget" : "targetToSource"
    const feeling = Math.min(
      LEVERAGE_RANGE.max,
      Math.max(LEVERAGE_RANGE.min, edge.leverage[direction] + shift),
    )

    return { ...edge, leverage: { ...edge.leverage, [direction]: feeling } }
  })
}

function respond(edges: GraphEdge[], personId: string, shift: number) {
  return shiftFeeling(edges, personId, personId, shift)
}

function strengthen(edges: GraphEdge[], personId: string) {
  return updateTie(edges, personId, (edge) => ({
    ...edge,
    type: Math.min(5, edge.type + 1) as GraphEdge["type"],
  }))
}

export function revertMoveOutcome<N extends GraphNode>(
  current: Network<N>,
  before: Network<N>,
): Network<N> {
  const previous = new Map(before.nodes.map((node) => [node.id, node.lastContact]))

  return {
    nodes: current.nodes.map((node) =>
      previous.has(node.id) && previous.get(node.id) !== node.lastContact
        ? { ...node, lastContact: previous.get(node.id) }
        : node,
    ),
    edges: before.edges,
  }
}

export function applyMoveOutcome<N extends GraphNode>(
  { nodes, edges }: Network<N>,
  move: Move,
  outcome: MoveOutcome,
  today: string,
): Network<N> {
  const shift = FEELING_SHIFT[outcome]

  switch (move.kind) {
    case "letGo":
      return { nodes, edges: updateTie(edges, move.personId, (edge) => ({ ...edge, type: 1 })) }
    case "ask":
      return {
        nodes: touch(nodes, [move.personId], today),
        edges:
          outcome === "warm"
            ? shiftFeeling(edges, move.personId, ME_NODE_ID, 1)
            : respond(edges, move.personId, shift),
      }
    case "revive": {
      const responded = respond(edges, move.personId, shift)

      return {
        nodes: touch(nodes, [move.personId], today),
        edges: outcome === "warm" ? strengthen(responded, move.personId) : responded,
      }
    }
    case "introduce":
      return {
        nodes: touch(nodes, [move.personId], today),
        edges: respond(connect(edges, ME_NODE_ID, move.personId), move.personId, shift),
      }
    case "broker": {
      const connected = connect(edges, move.personId, move.partnerId)

      return {
        nodes: touch(nodes, [move.personId, move.partnerId], today),
        edges:
          outcome === "warm"
            ? respond(respond(connected, move.personId, 1), move.partnerId, 1)
            : connected,
      }
    }
    default:
      return {
        nodes: touch(nodes, [move.personId], today),
        edges: respond(edges, move.personId, shift),
      }
  }
}
