import type { ReactNode } from "react"

import "./globals.css"

type RootLayoutProps = {
  children: ReactNode
}

/** Minimal root layout; locale-specific layout owns the document shell. */
export default function RootLayout({ children }: RootLayoutProps) {
  return children
}
