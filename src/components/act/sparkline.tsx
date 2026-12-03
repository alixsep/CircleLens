const WIDTH = 56
const HEIGHT = 20
const INSET = 3

export function Sparkline({ values, label }: { values: number[]; label: string }) {
  if (values.length < 2) return null

  const min = Math.min(...values)
  const span = Math.max(...values) - min
  const points = values.map((value, index) => ({
    x: INSET + (index * (WIDTH - 2 * INSET)) / (values.length - 1),
    y: span === 0 ? HEIGHT / 2 : HEIGHT - INSET - ((value - min) / span) * (HEIGHT - 2 * INSET),
  }))
  const last = points[points.length - 1]

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      width={WIDTH}
      height={HEIGHT}
      role="img"
      aria-label={label}
      className="shrink-0 overflow-visible"
    >
      <title>{label}</title>
      <polyline
        points={points.map(({ x, y }) => `${x},${y}`).join(" ")}
        fill="none"
        stroke="var(--color-neutral)"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r={2.5} fill="var(--color-text-main)" />
    </svg>
  )
}
