import { DEFAULT_LOCALE } from "@/i18n/locales"
import { BASE_PATH } from "@/lib/base-path"

const DEFAULT_LOCALE_PATH = `${BASE_PATH}/${DEFAULT_LOCALE}/`

export default function RootPage() {
  return (
    <html lang={DEFAULT_LOCALE}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `location.replace(${JSON.stringify(DEFAULT_LOCALE_PATH)} + location.search + location.hash)`,
          }}
        />
      </head>
      <body />
    </html>
  )
}
