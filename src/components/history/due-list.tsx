"use client"

import { useTranslations } from "next-intl"

import { SectionLabel } from "@/components/inspector/inspector-shell"
import { getFollowUps } from "@/lib/graph/plan"
import { cn } from "@/lib/utils"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { GraphNode } from "@/lib/graph/structure"

export type DueItem = { person: GraphNode; detail: string }

export function useFollowUps(today: string): DueItem[] {
  const t = useTranslations("Graph")
  const nodes = useGraphStore((state) => state.nodes)

  return getFollowUps(nodes, today).map(({ person, metDaysAgo }) => ({
    person,
    detail: t("metAgo", { days: metDaysAgo }),
  }))
}

export function DueList({
  title,
  items,
  className,
}: {
  title: string
  items: DueItem[]
  className?: string
}) {
  const revealNode = useGraphStore((state) => state.revealNode)
  const openView = useWorkspaceStore((state) => state.openView)

  return (
    <section className={cn("flex min-h-0 flex-col", className)}>
      <SectionLabel>{title}</SectionLabel>
      <ul className="flex min-h-0 scrollbar-thin flex-col gap-1 overflow-y-auto">
        {items.map(({ person, detail }) => (
          <li key={person.id}>
            <button
              type="button"
              className="bg-shade-2 hover:bg-shade-3 flex min-h-11 w-full cursor-pointer flex-col justify-center rounded-xl px-2.5 text-start transition-colors"
              onClick={() => {
                revealNode(person.id)
                openView("history")
              }}
            >
              <span className="text-text-main text-app-sm w-full truncate">{person.label}</span>
              <span className="text-text-muted text-app-xs">{detail}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
