"use client"

import { X } from "lucide-react"
import { Dialog as DialogPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

import type { ComponentProps } from "react"

export const Dialog = DialogPrimitive.Root

export function DialogContent({
  className,
  closeLabel,
  children,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & { closeLabel: string }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="data-[state=open]:animate-appear data-[state=closed]:animate-fade-out fixed inset-0 z-90 bg-black/55" />
      <DialogPrimitive.Content
        className={cn(
          "bg-shade-1 text-text-main text-app-md data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out fixed top-1/2 left-1/2 z-100 flex max-h-[min(86dvh,40rem)] w-[calc(100%-2rem)] max-w-md -translate-1/2 flex-col rounded-2xl p-4 shadow-[0_24px_80px_rgba(0,0,0,0.6)] outline-hidden",
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          aria-label={closeLabel}
          className="text-text-muted hover:text-text-main hover:bg-shade-3 absolute end-3 top-3 flex size-7 cursor-pointer items-center justify-center rounded-lg transition-colors"
        >
          <X className="size-4" aria-hidden="true" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title className={cn("text-app-lg pe-8 font-semibold", className)} {...props} />
  )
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
