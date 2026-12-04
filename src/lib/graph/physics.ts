import { hashToUnit } from "@/lib/utils"

import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"

export const PHYSICS = {
  REPULSION: 8000,
  SPRING: 0.02,
  SPRING_LENGTH: 200,
  EDGE_WEIGHT: 0.2,
  CENTERING: 0.002,
  DAMPING: 0.85,
  SETTLE_SPEED: 0.025,
  VELOCITY_CUTOFF: 0.01,
  SLEEP_SPEED: 0.01,
  CELL_SIZE: 700,
  STEP_MS: 1000 / 60,
  MAX_STEPS_PER_FRAME: 4,
} as const

type Node = GraphRuntimeNode

const cellOf = (value: number) => Math.floor(value / PHYSICS.CELL_SIZE)
const cellKey = (x: number, y: number) => `${x},${y}`

function separation(from: Node, to: Node, seed: string) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  if (dx || dy) return { dx, dy, distance: Math.hypot(dx, dy) }

  const angle = hashToUnit(seed) * Math.PI * 2
  return { dx: Math.cos(angle), dy: Math.sin(angle), distance: 1 }
}

function push(from: Node, to: Node, dx: number, dy: number, force: number) {
  from.vx -= dx * force
  from.vy -= dy * force
  to.vx += dx * force
  to.vy += dy * force
}

function repel(nodes: Node[]) {
  const cells = new Map<string, Node[]>()
  for (const node of nodes) {
    const key = cellKey(cellOf(node.x), cellOf(node.y))
    const cell = cells.get(key)
    if (cell) cell.push(node)
    else cells.set(key, [node])
  }

  for (const node of nodes) {
    const x = cellOf(node.x)
    const y = cellOf(node.y)

    for (let cellX = x - 1; cellX <= x + 1; cellX += 1) {
      for (let cellY = y - 1; cellY <= y + 1; cellY += 1) {
        for (const other of cells.get(cellKey(cellX, cellY)) ?? []) {
          if (other.id <= node.id) continue

          const { dx, dy, distance } = separation(other, node, `${node.id}:${other.id}`)
          if (distance > PHYSICS.CELL_SIZE) continue

          push(node, other, dx / distance, dy / distance, -PHYSICS.REPULSION / distance ** 2)
        }
      }
    }
  }
}

function attract(edges: GraphEdge[], nodeById: Map<string, Node>) {
  for (const edge of edges) {
    const source = nodeById.get(edge.source)
    const target = nodeById.get(edge.target)
    if (!source || !target) continue

    const { dx, dy, distance } = separation(source, target, edge.id)
    const force =
      (distance - PHYSICS.SPRING_LENGTH) * PHYSICS.SPRING * edge.type * PHYSICS.EDGE_WEIGHT

    push(source, target, dx / distance, dy / distance, -force)
  }
}

function integrate(node: Node, dragged: boolean) {
  node.vx = (node.vx - node.x * PHYSICS.CENTERING) * PHYSICS.DAMPING
  node.vy = (node.vy - node.y * PHYSICS.CENTERING) * PHYSICS.DAMPING
  if (dragged) return

  const speed = Math.hypot(node.vx, node.vy)
  if (speed < PHYSICS.SETTLE_SPEED) {
    const settle = speed / PHYSICS.SETTLE_SPEED
    node.vx = Math.abs(node.vx * settle) < PHYSICS.VELOCITY_CUTOFF ? 0 : node.vx * settle
    node.vy = Math.abs(node.vy * settle) < PHYSICS.VELOCITY_CUTOFF ? 0 : node.vy * settle
  }

  node.x += node.vx
  node.y += node.vy
}

/** Advances the layout one fixed step in place and reports whether anything is still moving. */
export function stepPhysics(
  nodes: Node[],
  edges: GraphEdge[],
  nodeById: Map<string, Node>,
  draggedNodeId: string | null,
) {
  repel(nodes)
  attract(edges, nodeById)
  for (const node of nodes) integrate(node, node.id === draggedNodeId)

  return nodes.some((node) => Math.hypot(node.vx, node.vy) >= PHYSICS.SLEEP_SPEED)
}
