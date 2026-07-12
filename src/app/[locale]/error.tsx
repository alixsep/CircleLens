"use client"

import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"

type ErrorPageProps = {
  error: Error & { digest?: string }
  reset: () => void
}

/** Localized route error boundary with a retry action from Next.js. */
export default function ErrorPage({ reset }: ErrorPageProps) {
  const t = useTranslations("ErrorPage")

  return (
    <main className="text-text-main grid min-h-dvh place-items-center px-6 text-center">
      <div className="flex max-w-md flex-col items-center gap-4">
        <p className="text-text-muted text-app-sm tracking-control uppercase">{t("kicker")}</p>
        <h1 className="text-3xl font-semibold">{t("title")}</h1>
        <p className="text-text-muted text-app-lg">{t("body")}</p>
        <Button onClick={reset}>{t("retry")}</Button>
      </div>
    </main>
  )
}
