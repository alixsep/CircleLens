"use client"

import { useEffect } from "react"

import { isTypingIn } from "@/lib/keyboard"
import { useGraphStore } from "@/store/use-graph-store"

export function getHistoryShortcuts() {
  return /Mac|iPhone|iPad/.test(navigator.userAgent)
    ? { undo: "⌘Z", redo: "⇧⌘Z" }
    : { undo: "Ctrl+Z", redo: "Ctrl+Shift+Z" }
}

export function useHistoryShortcuts() {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      if (
        !(event.metaKey || event.ctrlKey) ||
        isTypingIn(event.target) ||
        (key !== "z" && key !== "y")
      ) {
        return
      }

      event.preventDefault()
      const { undo, redo } = useGraphStore.getState()
      if (key === "y" || event.shiftKey) redo()
      else undo()
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])
}
