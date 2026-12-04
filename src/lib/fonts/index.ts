import localFont from "next/font/local"

const notoSans = localFont({
  src: "./NotoSans.ttf",
  display: "swap",
  variable: "--font-noto-sans",
  weight: "100 900",
})

const notoSansArabicUi = localFont({
  src: "./NotoSansArabicUI.ttf",
  display: "swap",
  variable: "--font-noto-sans-arabic-ui",
  weight: "100 900",
})

export const fontVariables = `${notoSans.variable} ${notoSansArabicUi.variable}`

export const canvasFontFamily = `${notoSans.style.fontFamily}, ${notoSansArabicUi.style.fontFamily}, sans-serif`
