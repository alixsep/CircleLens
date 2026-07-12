import { ATTRIBUTE_COLORS, NODE_RENDERING } from "@/lib/graph/canvas/config"

import type { GraphRuntimeNode } from "@/lib/graph/structure"

type MiniNode = Pick<GraphRuntimeNode, "W" | "R" | "S">

type MiniNodeVisualProps = {
  node?: MiniNode
  className?: string
}

/** Compact attribute-ring node used by both connection cards and the quick guide. */
export function MiniNodeVisual({ node, className }: MiniNodeVisualProps) {
  const rings = [
    { value: node?.W ?? 0, color: ATTRIBUTE_COLORS.W, radius: 6 },
    { value: node?.R ?? 0, color: ATTRIBUTE_COLORS.R, radius: 9 },
    { value: node?.S ?? 0, color: ATTRIBUTE_COLORS.S, radius: 12 },
  ] as const

  return (
    <svg width="32" height="32" viewBox="0 0 32 32" className={className} aria-hidden="true">
      {[6, 9, 12].map((radius) => (
        <circle
          key={radius}
          cx="16"
          cy="16"
          r={radius}
          fill="none"
          stroke={NODE_RENDERING.RING_BG}
          strokeWidth="1.5"
        />
      ))}
      {rings.map((ring) => {
        if (ring.value <= 0) return null

        const circumference = 2 * Math.PI * ring.radius
        const fillPercentage = Math.min(ring.value, NODE_RENDERING.RING_MAX_VALUE) / 5

        return (
          <circle
            key={ring.radius}
            cx="16"
            cy="16"
            r={ring.radius}
            fill="none"
            stroke={ring.color}
            strokeWidth="1.5"
            strokeDasharray={`${fillPercentage * circumference} ${circumference}`}
            strokeLinecap="round"
            transform="rotate(-90 16 16)"
          />
        )
      })}
      <circle
        cx="16"
        cy="16"
        r="3.5"
        fill={NODE_RENDERING.NOT_SELECTED_COLOR}
        stroke={NODE_RENDERING.BORDER_COLOR}
        strokeWidth="1"
      />
    </svg>
  )
}
