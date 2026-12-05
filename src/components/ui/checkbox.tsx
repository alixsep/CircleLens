"use client"

import { Check, Minus } from "lucide-react"
import { Checkbox as CheckboxPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

import type { ComponentProps } from "react"

export function Checkbox({ className, ...props }: ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      className={cn(
        "border-neutral data-[state=checked]:bg-text-main data-[state=checked]:border-text-main data-[state=indeterminate]:bg-text-main data-[state=indeterminate]:border-text-main text-shade-0 focus-visible:outline-text-muted flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm border transition-colors focus-visible:outline focus-visible:outline-offset-2 disabled:cursor-default disabled:opacity-40",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="group/check">
        <Check className="size-3 group-data-[state=indeterminate]/check:hidden" strokeWidth={3} />
        <Minus
          className="hidden size-3 group-data-[state=indeterminate]/check:block"
          strokeWidth={3}
        />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}
