import { EDGE_RENDERING } from "@/lib/graph/canvas/config"

import type { GraphEdge } from "@/lib/graph/structure"
import type { FC } from "react"

type EdgeVisualizerProps = {
  edgeType: GraphEdge["type"]
}

const EDGE_PREVIEW_ARROW_SIZE = {
  1: 7,
  2: 7,
  3: 7,
  4: 7,
  5: 10,
} as const satisfies Record<GraphEdge["type"], number>

/** Inline preview of how an edge strength is rendered in the main canvas. */
export const EdgeVisualizer: FC<EdgeVisualizerProps> = ({ edgeType }) => {
  const edgeConfig = EDGE_RENDERING.TYPES[edgeType] || EDGE_RENDERING.TYPES[3]
  const arrowSize = EDGE_PREVIEW_ARROW_SIZE[edgeType] || EDGE_PREVIEW_ARROW_SIZE[3]

  return (
    <div className="relative flex h-full min-h-5 w-full items-center opacity-80">
      <svg width="100%" height="100%" className="absolute inset-0">
        <line
          x1="0"
          y1="50%"
          x2="95%"
          y2="50%"
          stroke={EDGE_RENDERING.SELECTED_COLOR}
          strokeWidth={edgeConfig.width}
          strokeDasharray={edgeConfig.dash.length ? edgeConfig.dash.join(",") : undefined}
        />
      </svg>
      <div
        data-testid="edge-preview-arrow"
        className="absolute top-1/2 right-0 -translate-y-1/2"
        style={{
          width: 0,
          height: 0,
          borderTop: `${arrowSize / 1.5}px solid transparent`,
          borderBottom: `${arrowSize / 1.5}px solid transparent`,
          borderLeft: `${arrowSize}px solid ${EDGE_RENDERING.SELECTED_COLOR}`,
        }}
      />
    </div>
  )
}
