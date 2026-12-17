import { useMemo } from "react"

import { countTagged } from "@/lib/graph/tags"
import { useGraphStore } from "@/store/use-graph-store"

export function useTagUsage() {
  const tags = useGraphStore((state) => state.tags)
  const nodes = useGraphStore((state) => state.nodes)

  return useMemo(() => {
    const counts = countTagged(nodes)
    return { tags, counts, used: tags.filter((tag) => counts.has(tag.id)) }
  }, [tags, nodes])
}
