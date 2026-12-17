"use client"

import { useEffect } from "react"

import { isTypingIn } from "@/lib/keyboard"
import { useWorkspaceStore } from "@/store/use-workspace-store"

export const QUICK_ADD_SHORTCUT = "N"

export function useQuickAddShortcut() {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const modified = event.metaKey || event.ctrlKey || event.altKey
      const dialogOpen = document.querySelector("[role=dialog]") !== null
      if (event.key.toUpperCase() !== QUICK_ADD_SHORTCUT || modified || dialogOpen) return
      if (isTypingIn(event.target)) return

      event.preventDefault()
      useWorkspaceStore.getState().setQuickAddOpen(true)
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])
}
