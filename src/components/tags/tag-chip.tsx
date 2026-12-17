import { TAG_COLORS } from "@/lib/graph/tags"
import { cn } from "@/lib/utils"

import type { Tag } from "@/lib/graph/tags"

export function TagDot({ color, className }: { color: Tag["color"]; className?: string }) {
  return (
    <span
      className={cn("size-2 shrink-0 rounded-full", className)}
      style={{ backgroundColor: TAG_COLORS[color] }}
      aria-hidden="true"
    />
  )
}

export function TagChip({ tag }: { tag: Tag }) {
  return (
    <span className="bg-shade-2 text-app-xs text-text-main inline-flex h-6 max-w-full min-w-0 items-center gap-1.5 rounded-full px-2">
      <TagDot color={tag.color} />
      <bdi className="truncate">{tag.name}</bdi>
    </span>
  )
}
