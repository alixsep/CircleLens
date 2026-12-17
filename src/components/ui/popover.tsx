"use client"

import { Popover as PopoverPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

import type { ComponentProps } from "react"

export const Popover = PopoverPrimitive.Root
export const PopoverTrigger = PopoverPrimitive.Trigger
export const PopoverAnchor = PopoverPrimitive.Anchor

export function PopoverContent({
  className,
  align = "start",
  sideOffset = 6,
  ...props
}: ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        align={align}
        sideOffset={sideOffset}
        className={cn(
          "bg-shade-1 text-text-main ring-shade-3 z-100 rounded-xl p-2 shadow-[0_18px_60px_rgba(0,0,0,0.58)] ring-1 outline-hidden",
          "data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out",
          className,
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  )
}
