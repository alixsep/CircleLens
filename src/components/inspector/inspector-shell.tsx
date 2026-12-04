import { cn } from "@/lib/utils"

import type { ComponentPropsWithoutRef, ReactNode } from "react"

export function InspectorGrid({ className, ...props }: ComponentPropsWithoutRef<"div">) {
  return (
    <div
      className={cn("@inspector:min-h-full grid max-w-full grid-cols-1", className)}
      {...props}
    />
  )
}

export function InspectorSection({ className, ...props }: ComponentPropsWithoutRef<"section">) {
  return <section className={cn("min-w-0 p-3 pt-0", className)} {...props} />
}

export function InspectorFooter({ children }: { children: ReactNode }) {
  return <div className="mt-auto w-full pt-3">{children}</div>
}

export function SectionLabel({
  htmlFor,
  className,
  children,
}: {
  htmlFor?: string
  className?: string
  children: ReactNode
}) {
  const Tag = htmlFor ? "label" : "div"

  return (
    <Tag
      htmlFor={htmlFor}
      className={cn("text-text-muted text-app-sm tracking-control mb-1 uppercase", className)}
    >
      {children}
    </Tag>
  )
}
