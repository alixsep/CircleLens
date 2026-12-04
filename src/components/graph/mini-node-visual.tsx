import { ATTRIBUTE_COLORS, NODE_RENDERING } from "@/lib/graph/canvas/config"

import type { GraphNode } from "@/lib/graph/structure"

const RINGS = [
  { metric: "W", radius: 6 },
  { metric: "R", radius: 9 },
  { metric: "S", radius: 12 },
] as const

export function MiniNodeVisual({
  node,
  className,
}: {
  node?: Pick<GraphNode, "W" | "R" | "S">
  className?: string
}) {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" className={className} aria-hidden="true">
      <g fill="none" strokeWidth="1.5" strokeLinecap="round" transform="rotate(-90 16 16)">
        {RINGS.map(({ metric, radius }) => {
          const circumference = 2 * Math.PI * radius
          const share = Math.min(node?.[metric] ?? 0, NODE_RENDERING.RING_MAX_VALUE) / 5

          return (
            <g key={metric}>
              <circle cx="16" cy="16" r={radius} stroke={NODE_RENDERING.RING_BG} />
              {share > 0 && (
                <circle
                  cx="16"
                  cy="16"
                  r={radius}
                  stroke={ATTRIBUTE_COLORS[metric]}
                  strokeDasharray={`${share * circumference} ${circumference}`}
                />
              )}
            </g>
          )
        })}
      </g>
      <circle
        cx="16"
        cy="16"
        r="3.5"
        fill={NODE_RENDERING.FILL}
        stroke={NODE_RENDERING.BORDER_COLOR}
        strokeWidth="1"
      />
    </svg>
  )
}
