import { EDGE_RENDERING } from "@/lib/graph/canvas/config"

import type { GraphEdge } from "@/lib/graph/structure"

export function EdgeVisualizer({ edgeType }: { edgeType: GraphEdge["type"] }) {
  const { width, dash } = EDGE_RENDERING.TYPES[edgeType]
  const arrowSize = edgeType === 5 ? 10 : 7

  return (
    <div className="relative flex h-full min-h-5 w-full items-center opacity-80">
      <svg width="100%" height="100%" className="absolute inset-0">
        <line
          x1="0"
          y1="50%"
          x2="95%"
          y2="50%"
          stroke={EDGE_RENDERING.SELECTED_COLOR}
          strokeWidth={width}
          strokeDasharray={dash.length ? dash.join(",") : undefined}
        />
      </svg>
      <div
        className="absolute top-1/2 right-0 -translate-y-1/2"
        style={{
          borderTop: `${arrowSize / 1.5}px solid transparent`,
          borderBottom: `${arrowSize / 1.5}px solid transparent`,
          borderLeft: `${arrowSize}px solid ${EDGE_RENDERING.SELECTED_COLOR}`,
        }}
      />
    </div>
  )
}
