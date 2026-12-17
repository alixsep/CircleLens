"use client"

import { useTranslations } from "next-intl"

import { GripVertical } from "lucide-react"

import { TagDot } from "@/components/tags/tag-chip"
import { useLegendDrag } from "@/components/tags/use-legend-drag"
import { useTagUsage } from "@/components/tags/use-tag-usage"
import { cn } from "@/lib/utils"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { InspectorDock } from "@/store/use-workspace-store"

const DOCK_CLEARANCE = {
  bottom: "",
  left: "inspector:pl-106",
  right: "inspector:pr-106",
} as const satisfies Record<InspectorDock, string>

export function TagLegend() {
  const t = useTranslations("Tags")
  const { used, counts } = useTagUsage()
  const dock = useWorkspaceStore((state) => state.inspectorDock)
  const showTags = useWorkspaceStore((state) => state.display.tags)
  const tagFilter = useWorkspaceStore((state) => state.tagFilter)
  const setTagFilter = useWorkspaceStore((state) => state.setTagFilter)
  const { ref, offset, dragging, handle } = useLegendDrag()
  if (used.length === 0) return null

  return (
    <nav
      aria-label={t("legend")}
      className={cn(
        "animate-appear pointer-events-none fixed inset-x-0 top-11 z-40 flex justify-center px-3 transition-[opacity,visibility] duration-200",
        !showTags && "invisible opacity-0",
        DOCK_CLEARANCE[dock],
      )}
    >
      <div
        ref={ref}
        style={{ translate: `${offset.x}px ${offset.y}px` }}
        className={cn(
          "bg-shade-1/85 pointer-events-auto flex max-w-full items-center rounded-full p-1 shadow-[0_10px_36px_rgba(0,0,0,0.24)] backdrop-blur-sm",
          !dragging && "transition-[translate] duration-200",
        )}
      >
        <button
          type="button"
          aria-label={t("move")}
          className="text-text-muted/60 hover:text-text-main flex h-7 w-5 shrink-0 cursor-grab touch-none items-center justify-center rounded-full transition-colors active:cursor-grabbing"
          {...handle}
        >
          <GripVertical className="size-3.5" aria-hidden="true" />
        </button>
        <ul className="flex min-w-0 scrollbar-none gap-0.5 overflow-x-auto">
          {used.map((tag) => {
            const active = tag.id === tagFilter

            return (
              <li key={tag.id} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={active}
                  className={cn(
                    "text-text-muted hover:text-text-main text-app-xs flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-2.5 transition-colors",
                    active && "bg-shade-3 text-text-main",
                  )}
                  onClick={() => setTagFilter(active ? null : tag.id)}
                >
                  <TagDot color={tag.color} />
                  <bdi className="max-w-32 truncate">{tag.name}</bdi>
                  <span className="tabular-nums opacity-60">{counts.get(tag.id)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </nav>
  )
}
