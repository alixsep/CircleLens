import { PHYSICS_CONFIG } from "@/lib/graph/physics/config"

/**
 * Returns a non-zero squared distance for force math.
 *
 * @remarks
 * Overlapping nodes would otherwise divide by zero and poison velocities with
 * `Infinity` or `NaN`.
 */
export function getSafeDistanceSquared(dx: number, dy: number) {
  return dx * dx + dy * dy || PHYSICS_CONFIG.MIN_DISTANCE_SQUARED
}

/** Produces a deterministic unit displacement when two nodes exactly overlap. */
export function getSafeDisplacement(dx: number, dy: number, seed: string) {
  if (dx !== 0 || dy !== 0) return { dx, dy }

  let hash = 0
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0
  }

  const angle = (hash / 2 ** 32) * Math.PI * 2

  return {
    dx: Math.cos(angle),
    dy: Math.sin(angle),
  }
}
