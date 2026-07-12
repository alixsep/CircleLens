"use client"

import { useEffect, useState } from "react"

import { CircleLensIcon } from "@/components/top-bar/circlelens-icon"
import { LOADING_HINT_KEYS } from "@/lib/loading-splash/splash-screen"

import { LoadingGraphField } from "./graph-field"

import type { LoadingHintKey, LoadingSplashCopy } from "@/lib/loading-splash/splash-screen"

type LoadingSplashProps = {
  copy: LoadingSplashCopy
  isExiting?: boolean
}

/**
 * Full-screen loading experience shown while the localized app shell settles.
 *
 * @remarks
 * The hint is randomized after mount so server-rendered markup stays stable.
 */
export function LoadingSplash({ copy, isExiting = false }: LoadingSplashProps) {
  const [hintKey, setHintKey] = useState<LoadingHintKey>(LOADING_HINT_KEYS[0])

  useEffect(() => {
    const hintTimer = window.setTimeout(() => {
      setHintKey(LOADING_HINT_KEYS[Math.floor(Math.random() * LOADING_HINT_KEYS.length)])
    }, 0)

    return () => {
      window.clearTimeout(hintTimer)
    }
  }, [])

  return (
    <main
      className={`bg-shade-0 text-text-main fixed inset-0 isolate grid h-dvh place-items-center overflow-hidden px-6 text-center transition-[opacity,filter,clip-path] duration-900 ease-[cubic-bezier(0.22,1,0.36,1)] contain-[paint] [clip-path:inset(0_round_0)] motion-reduce:**:animate-none! ${
        isExiting
          ? "pointer-events-none opacity-0 blur-lg [clip-path:inset(42%_42%_round_2rem)]"
          : "blur-0"
      }`}
      aria-busy="true"
      aria-label={copy.ariaLabel}
    >
      <span
        className="pointer-events-none absolute inset-y-0 left-1/2 z-5 w-full min-w-175 -translate-x-1/2 bg-[radial-gradient(ellipse_at_center,transparent_0,transparent_24%,color-mix(in_srgb,var(--color-shade-0)_12%,transparent)_46%,color-mix(in_srgb,var(--color-shade-0)_54%,transparent)_76%,var(--color-shade-0)_100%)] mask-[radial-gradient(ellipse_at_center,transparent_0_28%,#000_84%)] [-webkit-mask-image:radial-gradient(ellipse_at_center,transparent_0_28%,#000_84%)]"
        aria-hidden="true"
      />
      <span className="sr-only">{copy.screenReader}</span>
      <LoadingGraphField />

      <section
        className="pointer-events-none absolute inset-0 z-10"
        role="status"
        aria-live="polite"
      >
        <div
          className="absolute top-1/2 left-1/2 grid size-26 -translate-x-1/2 -translate-y-1/2 place-items-center overflow-visible max-sm:h-23 max-sm:w-23"
          aria-hidden="true"
        >
          <CircleLensIcon
            className="relative z-10 block h-24 w-24 overflow-visible max-sm:h-22 max-sm:w-22"
            animateIntro
            showBackground={false}
            aria-hidden="true"
          />
        </div>
        <h1 className="text-text-main animate-loading-title-settle absolute top-[calc(50%+4.15rem)] left-1/2 max-w-[calc(100vw-3rem)] transform-[translate(-50%,0.35rem)] text-xl font-semibold tracking-normal opacity-0 max-sm:top-[calc(50%+3.75rem)] max-sm:text-lg">
          {copy.title}
        </h1>
      </section>

      <p className="text-text-muted text-app-md animate-loading-hint-settle absolute inset-x-6 bottom-8 z-10 translate-y-1 text-center tracking-normal opacity-0">
        {copy.hints[hintKey]}
      </p>
    </main>
  )
}
