import type { AnalysisKind } from "@/lib/graph/analysis"

export type AnalysisPathPoint = { x: number; y: number }
export type AnalysisPathStyle = "straight" | "zigzag" | "wave"

export type EdgeSegment = { sx: number; sy: number; tx: number; ty: number }

function hashSeed(seed: string) {
  let hash = 0
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0
  }
  return hash / 0xffffffff
}

/** Gives each analysis lens a small, legible line language without broad arcs. */
export function getAnalysisPathStyle(kind: AnalysisKind): AnalysisPathStyle {
  switch (kind) {
    case "goalFit":
    case "dormantTie":
      return "straight"
    case "warmPath":
    case "reciprocityGap":
      return "wave"
    case "bridgeRisk":
    case "coverage":
      return "zigzag"
  }
}

/** Builds a subtly moving, parallel analysis lane instead of repainting the base edge. */
export function getAnalysisPathPoints(
  segment: EdgeSegment,
  style: AnalysisPathStyle,
  seed: string,
  amplitude: number,
  wavelength: number,
  laneOffset = 0,
  motion = 0,
) {
  const dx = segment.tx - segment.sx
  const dy = segment.ty - segment.sy
  const length = Math.hypot(dx, dy)
  if (length === 0) return [{ x: segment.sx, y: segment.sy }]

  const normalX = -dy / length
  const normalY = dx / length
  const seedValue = hashSeed(seed)
  const lane = laneOffset * (seedValue > 0.5 ? 1 : -1)
  const steps =
    style === "straight"
      ? 1
      : style === "zigzag"
        ? Math.max(4, Math.ceil(length / (wavelength / 2)))
        : Math.max(8, Math.ceil(length / 5))
  const points: AnalysisPathPoint[] = []

  for (let index = 0; index <= steps; index += 1) {
    const progress = index / steps
    let offset = lane

    if (style === "zigzag") {
      offset += (index % 2 === 0 ? -1 : 1) * amplitude * 0.7
      offset += Math.sin(motion + seedValue * Math.PI * 2) * 0.35
    } else if (style === "wave") {
      const phase =
        (length * progress * Math.PI * 2) / wavelength + seedValue * Math.PI * 2 + motion
      offset += Math.sin(phase) * amplitude
    } else {
      offset += Math.sin(motion + seedValue * Math.PI * 2) * 0.35
    }

    points.push({
      x: segment.sx + dx * progress + normalX * offset,
      y: segment.sy + dy * progress + normalY * offset,
    })
  }

  return points
}
