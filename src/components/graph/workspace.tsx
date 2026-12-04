"use client"

import { useEffect } from "react"
import { useTranslations } from "next-intl"

import { toast } from "sonner"

import { GraphCanvas } from "@/components/graph/canvas"
import { useBackupReminder } from "@/components/graph/use-graph-files"
import { useHistoryShortcuts } from "@/components/graph/use-history-shortcuts"
import { usePlanSync } from "@/components/graph/use-plan-sync"
import { DockedInspector } from "@/components/inspector/docked-inspector"
import { TopBar } from "@/components/top-bar"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { GRAPH_STORAGE_KEY } from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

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
  usePlanSync()
  useHistoryShortcuts()
  useBackupReminder()

  useEffect(() => {
    useGraphStore.getState().loadGraph(fallbackGraph)
  }, [fallbackGraph])

  useEffect(() => {
    useWorkspaceStore.getState().restoreInspectorDock()
  }, [])

  useEffect(() => {
    const reloadFromOtherTab = ({ key }: StorageEvent) => {
      if (key === GRAPH_STORAGE_KEY) useGraphStore.getState().reloadSavedGraph()
    }

    window.addEventListener("storage", reloadFromOtherTab)
    return () => window.removeEventListener("storage", reloadFromOtherTab)
  }, [])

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
        <DockedInspector />
        <GraphCanvas />
        <Toaster />
      </main>
    </TooltipProvider>
  )
}
