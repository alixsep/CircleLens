"use client"

import { useRef } from "react"
import { useTranslations } from "next-intl"

import { toast } from "sonner"

import { createGraphData, GRAPH_EXPORT_FILE_NAME } from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"

const MAX_IMPORT_BYTES = 5 * 1024 * 1024

/** Browser-only import/export commands shared by the top bar. */
export function useGraphFiles() {
  const errorsT = useTranslations("Errors")
  const notificationsT = useTranslations("Notifications")
  const fileInputRef = useRef<HTMLInputElement>(null)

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
