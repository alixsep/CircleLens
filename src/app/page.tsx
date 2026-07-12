"use client"

import { useEffect } from "react"

const DEFAULT_LOCALE_PATH = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/en/`

/** Opens the default locale from the static repository-root entry point. */
export default function RootPage() {
  useEffect(() => {
    window.location.replace(DEFAULT_LOCALE_PATH)
  }, [])

  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <p>
        Redirecting to CircleLens.{" "}
        <a className="underline" href={DEFAULT_LOCALE_PATH}>
          Open CircleLens
        </a>
      </p>
    </main>
  )
}
