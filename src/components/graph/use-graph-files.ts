"use client"

import { useEffect, useRef } from "react"
import { useTranslations } from "next-intl"

import { toast } from "sonner"

import { useToday } from "@/components/graph/use-today"
import { deferBackupReminder, isBackupDue } from "@/lib/graph/persistence"
import { createGraphData, GRAPH_EXPORT_FILE_NAME } from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"

const MAX_IMPORT_BYTES = 5 * 1024 * 1024
const BACKUP_TOAST_MS = 12000

/** Browser-only import/export commands shared by the top bar. */
export function useGraphFiles() {
  const errorsT = useTranslations("Errors")
  const notificationsT = useTranslations("Notifications")
  const fileInputRef = useRef<HTMLInputElement>(null)
  const today = useToday()

  const exportGraph = () => {
    const state = useGraphStore.getState()
    const data = JSON.stringify(
      createGraphData(state.nodeIdCounter, state.nodes, state.edges, state.plan),
      null,
      2,
    )
    const blob = new Blob([data], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = GRAPH_EXPORT_FILE_NAME
    anchor.click()
    URL.revokeObjectURL(url)
    deferBackupReminder(localStorage, today)
    toast(notificationsT("exported"))
  }

  const importGraph = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return

    if (file.size > MAX_IMPORT_BYTES) {
      toast.error(errorsT("graphFileTooLarge"))
      return
    }

    const reader = new FileReader()
    reader.onload = (loadEvent) => {
      const json = loadEvent.target?.result
      const imported = typeof json === "string" && useGraphStore.getState().importGraph(json)

      if (!imported) {
        toast.error(errorsT("invalidGraphFileFormat"))
        return
      }

      toast(notificationsT("imported"))
    }
    reader.onerror = () => toast.error(errorsT("graphFileReadFailed"))
    reader.readAsText(file)
  }

  return { fileInputRef, exportGraph, importGraph }
}

export function useBackupReminder() {
  const actionsT = useTranslations("Actions")
  const notificationsT = useTranslations("Notifications")
  const { exportGraph } = useGraphFiles()
  const today = useToday()
  const nodeCount = useGraphStore((state) => state.nodes.length)
  const checkedRef = useRef(false)

  useEffect(() => {
    if (checkedRef.current || nodeCount === 0) return

    checkedRef.current = true
    if (
      !useGraphStore.getState().graphPersisted ||
      !isBackupDue(localStorage, nodeCount - 1, today)
    ) {
      return
    }

    deferBackupReminder(localStorage, today)
    void navigator.storage?.persist?.()
    toast(notificationsT("backupDue"), {
      duration: BACKUP_TOAST_MS,
      action: { label: actionsT("export"), onClick: exportGraph },
    })
  }, [actionsT, exportGraph, nodeCount, notificationsT, today])
}
