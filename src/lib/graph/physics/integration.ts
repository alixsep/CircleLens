import { PHYSICS_CONFIG } from "@/lib/graph/physics/config"

import type { GraphRuntimeNode } from "@/lib/graph/structure"

/** Pulls nodes gently toward the origin so isolated nodes remain discoverable. */
function applyCenteringForce(node: GraphRuntimeNode) {
  node.vx += -node.x * PHYSICS_CONFIG.CENTERING_STRENGTH
  node.vy += -node.y * PHYSICS_CONFIG.CENTERING_STRENGTH
}

/** Reduces velocity each frame to let the simulation settle. */
function applyDamping(node: GraphRuntimeNode) {
  node.vx *= PHYSICS_CONFIG.DAMPING
  node.vy *= PHYSICS_CONFIG.DAMPING
}

/** Snaps tiny velocities toward zero to avoid perpetual sub-pixel drift. */
function settleLowVelocityNode(node: GraphRuntimeNode) {
  const speed = Math.sqrt(node.vx * node.vx + node.vy * node.vy)

  if (speed >= PHYSICS_CONFIG.THRESHOLD) return

  const settleFactor = speed / PHYSICS_CONFIG.THRESHOLD

  node.vx *= settleFactor
  node.vy *= settleFactor

  if (Math.abs(node.vx) < PHYSICS_CONFIG.VELOCITY_CUTOFF) node.vx = 0
  if (Math.abs(node.vy) < PHYSICS_CONFIG.VELOCITY_CUTOFF) node.vy = 0
}

/**
 * Applies per-node integration after global forces have updated velocity.
 *
 * @remarks
 * Dragged nodes keep the centering and damping velocity effects but skip
 * position integration because pointer handling owns their coordinates.
 */
export function integrateNode(node: GraphRuntimeNode, draggedNodeId: string | null) {
  applyCenteringForce(node)
  applyDamping(node)

  if (draggedNodeId === node.id) return

  settleLowVelocityNode(node)

  node.x += node.vx
  node.y += node.vy
}
