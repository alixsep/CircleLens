"use client"

import { useEffect } from "react"

import { useGraphStore } from "@/store/use-graph-store"

const TEXT_ENTRY_SELECTOR = "input:not([type=range]), textarea, [contenteditable=true]"

export function getHistoryShortcuts() {
  return /Mac|iPhone|iPad/.test(navigator.userAgent)
    ? { undo: "⌘Z", redo: "⇧⌘Z" }
    : { undo: "Ctrl+Z", redo: "Ctrl+Shift+Z" }
}

export function useHistoryShortcuts() {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      const isEditing = event.target instanceof Element && event.target.closest(TEXT_ENTRY_SELECTOR)
      if (!(event.metaKey || event.ctrlKey) || isEditing || (key !== "z" && key !== "y")) return

      event.preventDefault()
      const { undo, redo } = useGraphStore.getState()
      if (key === "y" || event.shiftKey) redo()
      else undo()
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])
}
