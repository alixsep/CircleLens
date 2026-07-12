"use client"

import { useEffect, useState } from "react"

import { LoadingSplash } from "@/components/loading-splash"
import { LOADING_SPLASH_TIMING } from "@/lib/loading-splash/splash-screen"

import type { LoadingSplashCopy } from "@/lib/loading-splash/splash-screen"
import type { ReactNode } from "react"

type SplashPhase = "intro" | "exit" | "done"

type LoadingSplashGateProps = {
  children: ReactNode
  copy: LoadingSplashCopy
}

/**
 * Holds app content behind the branded splash until the intro and exit timings
 * have completed.
 *
 * @remarks
 * Application children mount when the splash begins exiting, so the main
 * canvas does not spend the intro rendering behind an opaque screen.
 */
export function LoadingSplashGate({ children, copy }: LoadingSplashGateProps) {
  const [splashPhase, setSplashPhase] = useState<SplashPhase>("intro")

  useEffect(() => {
    const introTimer = window.setTimeout(() => {
      setSplashPhase("exit")
    }, LOADING_SPLASH_TIMING.minDurationMs)

    const exitTimer = window.setTimeout(() => {
      setSplashPhase("done")
    }, LOADING_SPLASH_TIMING.minDurationMs + LOADING_SPLASH_TIMING.exitDurationMs)

    return () => {
      window.clearTimeout(introTimer)
      window.clearTimeout(exitTimer)
    }
  }, [])

  return (
    <>
      <div
        className={`min-h-dvh overflow-hidden transition-[opacity,filter] duration-900 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          splashPhase === "intro"
            ? "pointer-events-none opacity-0 blur-[18px]"
            : "blur-0 opacity-100"
        }`}
        aria-hidden={splashPhase !== "done"}
      >
        {splashPhase === "intro" ? null : children}
      </div>
      {splashPhase !== "done" && <LoadingSplash copy={copy} isExiting={splashPhase === "exit"} />}
    </>
  )
}
