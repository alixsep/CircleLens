import { DEFAULT_LOCALE } from "@/i18n/locales"

const DEFAULT_LOCALE_PATH = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/${DEFAULT_LOCALE}/`

export default function RootPage() {
  return (
    <html lang={DEFAULT_LOCALE}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `location.replace(${JSON.stringify(DEFAULT_LOCALE_PATH)})`,
          }}
        />
      </head>
      <body />
    </html>
  )
}
