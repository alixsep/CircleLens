import type { HighlightPattern } from "@/lib/graph/analysis"

export type AnalysisPathPoint = { x: number; y: number }

export type EdgeSegment = { sx: number; sy: number; tx: number; ty: number }

function hashSeed(seed: string) {
  let hash = 0
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0
  }
  return hash / 0xffffffff
}

/** Builds a subtly moving, parallel analysis lane instead of repainting the base edge. */
export function getAnalysisPathPoints(
  segment: EdgeSegment,
  style: HighlightPattern,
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

export function measurePolyline(points: AnalysisPathPoint[]) {
  const lengths = [0]

  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1]
    const point = points[index]
    lengths.push(lengths[index - 1] + Math.hypot(point.x - previous.x, point.y - previous.y))
  }

  return lengths
}

function interpolate(a: AnalysisPathPoint, b: AnalysisPathPoint, ratio: number) {
  return { x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio }
}

export function slicePolyline(
  points: AnalysisPathPoint[],
  lengths: number[],
  from: number,
  to: number,
) {
  const start = Math.max(0, from)
  const end = Math.min(lengths[lengths.length - 1], to)
  if (end <= start) return []

  const pointAt = (distance: number) => {
    const index = Math.max(
      1,
      lengths.findIndex((length) => length >= distance),
    )
    const span = lengths[index] - lengths[index - 1]

    return interpolate(
      points[index - 1],
      points[index],
      span === 0 ? 0 : (distance - lengths[index - 1]) / span,
    )
  }
  const inner = points.filter((_, index) => lengths[index] > start && lengths[index] < end)

  return [pointAt(start), ...inner, pointAt(end)]
}
