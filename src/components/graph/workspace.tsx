"use client"

import { useEffect } from "react"
import { useTranslations } from "next-intl"

import { toast } from "sonner"

import { GraphCanvas } from "@/components/graph/canvas"
import { BottomInspector } from "@/components/inspector/bottom-inspector"
import { TopBar } from "@/components/top-bar"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useGraphStore } from "@/store/use-graph-store"

import type { GraphData } from "@/lib/graph/structure"

type GraphWorkspaceProps = {
  fallbackGraph: GraphData
}

/**
 * Loads the persisted graph, then renders the canvas-first application shell.
 *
 * @remarks
 * The fallback graph is created on the server with localized labels. Client
 * storage wins when available.
 */
export function GraphWorkspace({ fallbackGraph }: GraphWorkspaceProps) {
  const notificationsT = useTranslations("Notifications")
  const persistenceIssue = useGraphStore((state) => state.persistenceIssue)
  const clearPersistenceIssue = useGraphStore((state) => state.clearPersistenceIssue)

  useEffect(() => {
    useGraphStore.getState().loadGraph(fallbackGraph)
  }, [fallbackGraph])

  useEffect(() => {
    if (!persistenceIssue) return

    switch (persistenceIssue) {
      case "invalidSavedGraph":
        toast.error(notificationsT("invalidSavedGraphPreserved"))
        break
      case "recoveredBackup":
        toast(notificationsT("recoveredBackup"))
        break
      case "storageUnavailable":
        toast.error(notificationsT("storageUnavailable"))
        break
      case "saveFailed":
        toast.error(notificationsT("saveFailed"))
        break
    }

    clearPersistenceIssue()
  }, [clearPersistenceIssue, notificationsT, persistenceIssue])

  return (
    <TooltipProvider>
      <main className="text-app-md text-text-main relative h-full w-full overflow-hidden select-none">
        <TopBar />
        <BottomInspector />
        <GraphCanvas />
        <Toaster />
      </main>
    </TooltipProvider>
  )
}
