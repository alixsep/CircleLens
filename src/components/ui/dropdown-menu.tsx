"use client"

import { Check, ChevronRight } from "lucide-react"
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

import type { ComponentProps } from "react"

export const DropdownMenu = DropdownMenuPrimitive.Root
export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger
export const DropdownMenuGroup = DropdownMenuPrimitive.Group
export const DropdownMenuRadioGroup = DropdownMenuPrimitive.RadioGroup

export function DropdownMenuContent({
  className,
  sideOffset = 6,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Content>) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        sideOffset={sideOffset}
        className={cn(
          "bg-shade-1 text-text-main z-100 min-w-48 overflow-hidden rounded-xl p-1.5 shadow-[0_18px_60px_rgba(0,0,0,0.58)]",
          "data-[state=open]:animate-fade-in",
          className,
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  )
}

export function DropdownMenuItem({
  className,
  inset,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Item> & { inset?: boolean }) {
  return (
    <DropdownMenuPrimitive.Item
      className={cn(
        "data-disabled:text-text-muted data-highlighted:bg-shade-2 text-app-sm flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 outline-hidden select-none data-disabled:pointer-events-none",
        inset && "ps-8",
        className,
      )}
      {...props}
    />
  )
}

export function DropdownMenuLabel({
  className,
  inset,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Label> & { inset?: boolean }) {
  return (
    <DropdownMenuPrimitive.Label
      className={cn(
        "text-text-muted text-app-xs px-2.5 py-1.5 font-medium tracking-[0.12em] uppercase",
        inset && "ps-8",
        className,
      )}
      {...props}
    />
  )
}

export function DropdownMenuSeparator({
  className,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
  return (
    <DropdownMenuPrimitive.Separator className={cn("bg-shade-2 my-1 h-px", className)} {...props} />
  )
}

export function DropdownMenuRadioItem({
  children,
  className,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.RadioItem>) {
  return (
    <DropdownMenuPrimitive.RadioItem
      className={cn(
        "data-highlighted:bg-shade-2 text-app-sm relative flex cursor-pointer items-center rounded-lg py-2 ps-8 pe-2.5 outline-hidden select-none",
        className,
      )}
      {...props}
    >
      <span className="absolute inset-s-2.5 flex size-3.5 items-center justify-center">
        <DropdownMenuPrimitive.ItemIndicator>
          <Check className="size-3.5" />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownMenuPrimitive.RadioItem>
  )
}

export const DropdownMenuSub = DropdownMenuPrimitive.Sub

export function DropdownMenuSubTrigger({
  children,
  className,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.SubTrigger>) {
  return (
    <DropdownMenuPrimitive.SubTrigger
      className={cn(
        "data-highlighted:bg-shade-2 data-[state=open]:bg-shade-2 text-app-sm flex cursor-pointer items-center rounded-lg px-2.5 py-2 outline-hidden select-none",
        className,
      )}
      {...props}
    >
      {children}
      <ChevronRight className="ms-auto size-3.5 rtl:rotate-180" />
    </DropdownMenuPrimitive.SubTrigger>
  )
}

export function DropdownMenuSubContent({
  className,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.SubContent>) {
  return (
    <DropdownMenuPrimitive.SubContent
      className={cn(
        "bg-shade-1 text-text-main z-100 min-w-44 rounded-xl p-1.5 shadow-[0_18px_60px_rgba(0,0,0,0.58)]",
        className,
      )}
      {...props}
    />
  )
}
