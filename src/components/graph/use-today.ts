"use client"

import { useSyncExternalStore } from "react"

import { getMsUntilTomorrow, toIsoDate } from "@/lib/date"

function subscribe(onChange: () => void) {
  let timer: ReturnType<typeof setTimeout>

  const scheduleMidnight = () => {
    timer = setTimeout(() => {
      onChange()
      scheduleMidnight()
    }, getMsUntilTomorrow(new Date()))
  }

  scheduleMidnight()
  document.addEventListener("visibilitychange", onChange)

  return () => {
    clearTimeout(timer)
    document.removeEventListener("visibilitychange", onChange)
  }
}

const getToday = () => toIsoDate(new Date())

export function useToday() {
  return useSyncExternalStore(subscribe, getToday, getToday)
}
