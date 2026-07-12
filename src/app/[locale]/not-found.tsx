import { useTranslations } from "next-intl"

import { ButtonLink } from "@/components/ui/button"

/** Localized 404 page for valid locale segments. */
export default function NotFoundPage() {
  const t = useTranslations("NotFoundPage")

  return (
    <main className="text-text-main grid min-h-dvh place-items-center px-6 text-center">
      <div className="flex max-w-md flex-col items-center gap-4">
        <p className="text-text-muted text-app-sm tracking-control uppercase">{t("kicker")}</p>
        <h1 className="text-3xl font-semibold">{t("title")}</h1>
        <p className="text-text-muted text-app-lg">{t("body")}</p>
        <ButtonLink href="/">{t("home")}</ButtonLink>
      </div>
    </main>
  )
}
