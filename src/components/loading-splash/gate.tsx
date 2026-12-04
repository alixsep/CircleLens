"use client"

import { useEffect, useState } from "react"

import { LoadingSplash } from "@/components/loading-splash"
import { LOADING_SPLASH_TIMING } from "@/lib/loading-splash/splash-screen"
import { cn } from "@/lib/utils"

import type { LoadingSplashCopy } from "@/lib/loading-splash/splash-screen"
import type { ReactNode } from "react"

/** The app mounts as the splash starts leaving, so the canvas never renders behind an opaque screen. */
export function LoadingSplashGate({
  children,
  copy,
}: {
  children: ReactNode
  copy: LoadingSplashCopy
}) {
  const [phase, setPhase] = useState<"intro" | "exit" | "done">("intro")

  useEffect(() => {
    const { minDurationMs, exitDurationMs } = LOADING_SPLASH_TIMING
    const timers = [
      setTimeout(() => setPhase("exit"), minDurationMs),
      setTimeout(() => setPhase("done"), minDurationMs + exitDurationMs),
    ]

    return () => timers.forEach(clearTimeout)
  }, [])

  return (
    <>
      <div
        className={cn(
          "blur-0 min-h-dvh overflow-hidden transition-[opacity,filter] duration-900 ease-[cubic-bezier(0.22,1,0.36,1)]",
          phase === "intro" && "pointer-events-none opacity-0 blur-[18px]",
        )}
        aria-hidden={phase !== "done"}
      >
        {phase !== "intro" && children}
      </div>
      {phase !== "done" && <LoadingSplash copy={copy} isExiting={phase === "exit"} />}
    </>
  )
}
