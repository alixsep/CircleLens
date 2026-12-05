"use client"

import { useEffect } from "react"

import { useGraphStore } from "@/store/use-graph-store"

export const AUTO_LOCK_MINUTES = 2
const AUTO_LOCK_MS = AUTO_LOCK_MINUTES * 60_000

export function useAutoLock() {
  useEffect(() => {
    let hiddenAt: number | null = null
    let timer: ReturnType<typeof setTimeout> | undefined
    const lock = () => void useGraphStore.getState().lock()

    const handleVisibility = () => {
      clearTimeout(timer)
      if (document.hidden) {
        hiddenAt = Date.now()
        timer = setTimeout(lock, AUTO_LOCK_MS)
        return
      }

      if (hiddenAt !== null && Date.now() - hiddenAt >= AUTO_LOCK_MS) lock()
      hiddenAt = null
    }

    document.addEventListener("visibilitychange", handleVisibility)
    return () => {
      clearTimeout(timer)
      document.removeEventListener("visibilitychange", handleVisibility)
    }
  }, [])
}
