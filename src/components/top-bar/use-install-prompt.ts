"use client"

import { useSyncExternalStore } from "react"

type InstallPromptEvent = Event & { prompt: () => Promise<unknown> }

let deferredPrompt: InstallPromptEvent | null = null
const listeners = new Set<() => void>()

function setPrompt(prompt: InstallPromptEvent | null) {
  deferredPrompt = prompt
  listeners.forEach((listener) => listener())
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault()
    setPrompt(event as InstallPromptEvent)
  })
  window.addEventListener("appinstalled", () => setPrompt(null))
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useInstallPrompt() {
  const prompt = useSyncExternalStore(
    subscribe,
    () => deferredPrompt,
    () => null,
  )

  return (
    prompt &&
    (async () => {
      await prompt.prompt()
      setPrompt(null)
    })
  )
}
