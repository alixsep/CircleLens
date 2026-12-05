"use client"

import { Dialog as DialogPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

import type { ComponentProps } from "react"

export const Dialog = DialogPrimitive.Root

export function DialogContent({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-90 bg-black/55" />
      <DialogPrimitive.Content
        className={cn(
          "bg-shade-1 text-text-main text-app-md data-[state=open]:animate-fade-in fixed top-1/2 left-1/2 z-100 flex max-h-[min(86dvh,40rem)] w-[calc(100%-2rem)] max-w-md -translate-1/2 flex-col rounded-2xl p-4 shadow-[0_24px_80px_rgba(0,0,0,0.6)] outline-hidden",
          className,
        )}
        {...props}
      />
    </DialogPrimitive.Portal>
  )
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title className={cn("text-app-lg font-semibold", className)} {...props} />
}

export function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn("text-text-muted text-app-sm mt-1 leading-relaxed", className)}
      {...props}
    />
  )
}
