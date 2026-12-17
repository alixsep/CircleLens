import type { Point } from "@/lib/graph/canvas/camera"

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

export function orbit(center: Point, radius: number, index: number): Point {
  const angle = index * GOLDEN_ANGLE
  return { x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) }
}
