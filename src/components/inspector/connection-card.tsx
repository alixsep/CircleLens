import { useTranslations } from "next-intl"

import { MiniNodeVisual } from "@/components/graph/mini-node-visual"

import { EdgeVisualizer } from "./edge-visualizer"

import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"
import type { GraphState } from "@/store/use-graph-store"
import type { FC, KeyboardEvent } from "react"

type ConnectionCardProps = {
  edge: GraphEdge
  target?: GraphRuntimeNode
  store: GraphState
}

/**
 * Compact relationship preview that selects the edge when clicked.
 *
 * @remarks
 * Missing opposite nodes are displayed as unknown so stale edges remain
 * editable instead of crashing the inspector.
 */
export const ConnectionCard: FC<ConnectionCardProps> = ({ edge, target, store }) => {
  const graphT = useTranslations("Graph")
  const targetLabel = target?.label || graphT("unknownNode")
  const selectEdge = () => store.setSelection(null, edge.id)
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Enter" && event.key !== " ") return

    event.preventDefault()
    selectEdge()
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${graphT("connections")}: ${targetLabel}`}
      className="focus-visible:outline-text-muted group bg-shade-2 hover:bg-shade-3 relative flex min-h-24 w-full min-w-0 cursor-pointer flex-col items-center justify-between overflow-hidden rounded-xl p-2.5 transition-colors focus-visible:outline focus-visible:outline-offset-2"
      onClick={selectEdge}
      onKeyDown={handleKeyDown}
    >
      <div dir="ltr" className="mb-2 flex h-10 w-full items-center justify-center gap-1.5 pl-2">
        <div className="relative flex h-full min-h-5 min-w-0 flex-1 items-center pr-1">
          <EdgeVisualizer edgeType={edge.type} />
        </div>
        <div className="relative flex h-8 w-8 shrink-0 items-center justify-center transition-all group-hover:drop-shadow-[0_0_4px_var(--color-connection-glow)]">
          <MiniNodeVisual node={target} className="overflow-visible" />
        </div>
      </div>
      <span className="text-app-md text-connection-label inline-block w-full truncate text-center font-medium">
        {targetLabel}
      </span>
    </div>
  )
}
