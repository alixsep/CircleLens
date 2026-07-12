"use client"

import { Toaster as Sonner } from "sonner"

import type { ComponentProps } from "react"

/** Borderless, low-noise toast viewport used for workspace feedback. */
export function Toaster(props: ComponentProps<typeof Sonner>) {
  return (
    <Sonner
      theme="dark"
      position="bottom-right"
      visibleToasts={3}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "bg-shade-2 text-text-main text-app-md flex min-w-56 items-center rounded-xl px-3 py-2.5 shadow-[0_16px_44px_rgba(0,0,0,0.48)]",
          title: "font-medium",
          description: "text-text-muted text-app-sm mt-0.5",
        },
      }}
      style={{ fontFamily: "inherit" }}
      {...props}
    />
  )
}
