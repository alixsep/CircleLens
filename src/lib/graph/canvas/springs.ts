const SPRING = { frequency: 18, damping: 0.7 }
const REST = 0.001

const DECAY_RATE = SPRING.frequency * SPRING.damping
const OSCILLATION = SPRING.frequency * Math.sqrt(1 - SPRING.damping ** 2)

type Motion = { value: number; velocity: number }
type Phase = { decay: number; cos: number; sin: number }

export type Ease = (key: string, target: number, from?: number) => number

function getPhase(elapsedMs: number): Phase {
  const seconds = elapsedMs / 1000
  if (!Number.isFinite(seconds)) return { decay: 0, cos: 0, sin: 0 }

  return {
    decay: Math.exp(-DECAY_RATE * seconds),
    cos: Math.cos(OSCILLATION * seconds),
    sin: Math.sin(OSCILLATION * seconds),
  }
}

function spring({ value, velocity }: Motion, target: number, { decay, cos, sin }: Phase): Motion {
  const offset = value - target
  const next = {
    value: target + decay * (offset * cos + ((velocity + DECAY_RATE * offset) / OSCILLATION) * sin),
    velocity:
      decay *
      (velocity * cos -
        ((SPRING.frequency ** 2 * offset + DECAY_RATE * velocity) / OSCILLATION) * sin),
  }
  const resting = Math.abs(next.value - target) < REST && Math.abs(next.velocity) < REST

  return resting ? { value: target, velocity: 0 } : next
}

export function createSprings() {
  const motions = new Map<string, Motion>()
  const touched = new Set<string>()
  let phase = getPhase(0)
  let drawnBefore = false

  const ease: Ease = (key, target, from = target) => {
    const start = { value: drawnBefore ? from : target, velocity: 0 }
    const motion = spring(motions.get(key) ?? start, target, phase)

    motions.set(key, motion)
    touched.add(key)
    return motion.value
  }

  const advance = (elapsedMs: number) => {
    for (const key of motions.keys()) if (!touched.has(key)) motions.delete(key)
    drawnBefore ||= touched.size > 0
    touched.clear()
    phase = getPhase(elapsedMs)
  }

  return { ease, advance }
}
