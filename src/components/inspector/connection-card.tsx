import { useTranslations } from "next-intl"

import { MiniNodeVisual } from "@/components/graph/mini-node-visual"
import { useGraphStore } from "@/store/use-graph-store"

import { EdgeVisualizer } from "./edge-visualizer"

import type { GraphEdge, GraphNode } from "@/lib/graph/structure"

export function ConnectionCard({ edge, target }: { edge: GraphEdge; target?: GraphNode }) {
  const t = useTranslations("Graph")
  const setSelection = useGraphStore((state) => state.setSelection)
  const label = target?.label || t("unknownNode")

  return (
    <button
      type="button"
      aria-label={`${t("connections")}: ${label}`}
      className="focus-visible:outline-text-muted group bg-shade-2 hover:bg-shade-3 relative flex min-h-24 w-full min-w-0 cursor-pointer flex-col items-center justify-between overflow-hidden rounded-xl p-2.5 transition-colors focus-visible:outline focus-visible:outline-offset-2"
      onClick={() => setSelection(null, edge.id)}
    >
      <span dir="ltr" className="mb-2 flex h-10 w-full items-center justify-center gap-1.5 pl-2">
        <span className="relative flex h-full min-h-5 min-w-0 flex-1 items-center pr-1">
          <EdgeVisualizer edgeType={edge.type} />
        </span>
        <span className="relative flex size-8 shrink-0 items-center justify-center transition-all group-hover:drop-shadow-[0_0_4px_var(--color-connection-glow)]">
          <MiniNodeVisual node={target} className="overflow-visible" />
        </span>
      </span>
      <span className="text-app-md text-connection-label inline-block w-full truncate text-center font-medium">
        {label}
      </span>
    </button>
  )
}
