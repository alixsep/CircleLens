"use client"

import { Command as CommandPrimitive } from "cmdk"

import { cn } from "@/lib/utils"

import type { ComponentProps } from "react"

export function Command({ className, ...props }: ComponentProps<typeof CommandPrimitive>) {
  return <CommandPrimitive className={cn("flex min-w-0 flex-col", className)} {...props} />
}

export function CommandInput({
  className,
  ...props
}: ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <CommandPrimitive.Input
      className={cn(
        "text-text-main text-app-md bg-shade-2 focus:bg-shade-3 h-9 w-full rounded-lg px-2.5 transition-colors outline-none",
        className,
      )}
      {...props}
    />
  )
}

export function CommandList({ className, ...props }: ComponentProps<typeof CommandPrimitive.List>) {
  return (
    <CommandPrimitive.List
      className={cn("mt-1.5 max-h-60 scrollbar-thin overflow-y-auto", className)}
      {...props}
    />
  )
}

export function CommandItem({ className, ...props }: ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      className={cn(
        "data-[selected=true]:bg-shade-2 text-app-sm flex min-h-9 cursor-pointer items-center gap-2 rounded-lg px-2.5 outline-hidden select-none",
        className,
      )}
      {...props}
    />
  )
}

export function CommandEmpty({
  className,
  ...props
}: ComponentProps<typeof CommandPrimitive.Empty>) {
  return (
    <CommandPrimitive.Empty
      className={cn("text-text-muted text-app-sm px-2.5 py-2", className)}
      {...props}
    />
  )
}
