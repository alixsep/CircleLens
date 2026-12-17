"use client"

import { Toaster as Sonner } from "sonner"

import type { ComponentProps } from "react"

export function Toaster(props: ComponentProps<typeof Sonner>) {
  return (
    <Sonner
      theme="dark"
      position="top-right"
      offset={{ top: 88 }}
      mobileOffset={{ top: 88 }}
      visibleToasts={3}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "bg-shade-2 text-text-main text-app-md flex min-w-56 items-center gap-3 rounded-xl px-3 py-2.5 shadow-[0_16px_44px_rgba(0,0,0,0.48)]",
          actionButton:
            "bg-shade-4 hover:text-text-main text-text-muted text-app-sm ms-auto shrink-0 cursor-pointer rounded-lg px-2 py-1 font-medium transition-colors",
          title: "font-medium",
          description: "text-text-muted text-app-sm mt-0.5",
        },
      }}
      style={{ fontFamily: "inherit" }}
      {...props}
    />
  )
}
