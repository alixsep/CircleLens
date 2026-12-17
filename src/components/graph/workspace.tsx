"use client"

import { useEffect } from "react"
import { useTranslations } from "next-intl"

import { toast } from "sonner"

import { AgentDialog } from "@/components/agent/agent-dialog"
import { useAgentLink } from "@/components/agent/use-agent-link"
import { GraphCanvas } from "@/components/graph/canvas"
import { useBackupReminder } from "@/components/graph/use-graph-files"
import { usePlanSync } from "@/components/graph/use-plan-sync"
import { useServiceWorker } from "@/components/graph/use-service-worker"
import { DockedInspector } from "@/components/inspector/docked-inspector"
import { LockScreen } from "@/components/lock/lock-screen"
import { useAutoLock } from "@/components/lock/use-auto-lock"
import { QuickAddDialog } from "@/components/quick-add/quick-add-dialog"
import { ShortcutsDialog } from "@/components/shortcuts/shortcuts-dialog"
import { useAppShortcuts } from "@/components/shortcuts/use-app-shortcuts"
import { TagLegend } from "@/components/tags/tag-legend"
import { TopBar } from "@/components/top-bar"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { GRAPH_STORAGE_KEY } from "@/lib/graph/persistence"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { GraphData } from "@/lib/graph/structure"

export function GraphWorkspace({ fallbackGraph }: { fallbackGraph: GraphData }) {
  const notificationsT = useTranslations("Notifications")
  const lockT = useTranslations("Lock")
  const access = useGraphStore((state) => state.access)
  const persistenceIssue = useGraphStore((state) => state.persistenceIssue)
  const dock = useWorkspaceStore((state) => state.inspectorDock)
  usePlanSync()
  useBackupReminder()
  useServiceWorker()
  useAutoLock()
  useAppShortcuts()
  useAgentLink()

  useEffect(() => {
    void useGraphStore.getState().loadGraph(fallbackGraph)
    useWorkspaceStore.getState().restorePreferences()
  }, [fallbackGraph])

  useEffect(() => {
    const reloadFromOtherTab = ({ key }: StorageEvent) => {
      if (key === GRAPH_STORAGE_KEY) void useGraphStore.getState().reloadSavedGraph()
    }

    window.addEventListener("storage", reloadFromOtherTab)
    return () => window.removeEventListener("storage", reloadFromOtherTab)
  }, [])

  useEffect(() => {
    if (!persistenceIssue) return

    const notify = persistenceIssue === "recoveredBackup" ? toast : toast.error
    notify(notificationsT(persistenceIssue))
    useGraphStore.getState().clearPersistenceIssue()
  }, [notificationsT, persistenceIssue])

  const eraseGraph = async () => {
    if (await useGraphStore.getState().eraseGraph(fallbackGraph)) toast(lockT("erased"))
  }

  return (
    <TooltipProvider>
      {access === "open" && (
        <main className="text-app-md text-text-main relative h-full w-full overflow-hidden select-none">
          <TopBar />
          <TagLegend />
          <DockedInspector />
          <GraphCanvas />
          <QuickAddDialog />
          <ShortcutsDialog />
          <AgentDialog />
        </main>
      )}
      {access === "locked" && (
        <LockScreen
          onUnlock={(passphrase) => useGraphStore.getState().loadGraph(fallbackGraph, passphrase)}
          onRecover={(recoveryKey, passphrase) =>
            useGraphStore.getState().recover(fallbackGraph, recoveryKey, passphrase)
          }
          onErase={eraseGraph}
        />
      )}
      <Toaster position={dock === "right" ? "top-left" : "top-right"} />
    </TooltipProvider>
  )
}
