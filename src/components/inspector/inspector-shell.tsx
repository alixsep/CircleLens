import { cn } from "@/lib/utils"

import type { ComponentPropsWithoutRef, ReactNode } from "react"

const INSPECTOR_GRID_CLASS_NAME = "@inspector:min-h-full grid max-w-full grid-cols-1 gap-0"
const INSPECTOR_SECTION_CLASS_NAME = "min-w-0 p-3 pt-0"

type InspectorGridProps = ComponentPropsWithoutRef<"div">

/** Shared responsive grid frame for inspector editors. */
export function InspectorGrid({ className, ...props }: InspectorGridProps) {
  return <div className={cn(INSPECTOR_GRID_CLASS_NAME, className)} {...props} />
}

type InspectorSectionProps = ComponentPropsWithoutRef<"section">

/** Shared section padding keeps editor columns aligned with one another. */
export function InspectorSection({ className, ...props }: InspectorSectionProps) {
  return <section className={cn(INSPECTOR_SECTION_CLASS_NAME, className)} {...props} />
}

type InspectorFooterProps = {
  children: ReactNode
}

export function InspectorFooter({ children }: InspectorFooterProps) {
  return <div className="mt-auto w-full pt-3">{children}</div>
}

type InspectorBarProps = {
  children: ReactNode
}

/** Fixed-height bar wrapper shared by the inspector header controls. */
export function InspectorBar({ children }: InspectorBarProps) {
  return <div className="flex h-12 shrink-0 items-stretch">{children}</div>
}

type InspectorBarButtonProps = ComponentPropsWithoutRef<"button">

/** Shared inspector-bar button treatment and interaction surface. */
export function InspectorBarButton({ className, ...props }: InspectorBarButtonProps) {
  return (
    <button
      className={cn(
        "text-text-muted hover:text-text-main flex cursor-pointer items-center transition-colors",
        className,
      )}
      {...props}
    />
  )
}

type InspectorContentProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  children: ReactNode
  isExpanded: boolean
}

/** Scroll/fade wrapper with one canonical content gutter for every inspector view. */
export function InspectorContent({
  children,
  className,
  isExpanded,
  ...props
}: InspectorContentProps) {
  return (
    <div
      className={cn(
        "@inspector:overflow-y-hidden min-h-0 max-w-full flex-1 scrollbar-thin overflow-x-hidden overflow-y-auto overscroll-contain transition-opacity duration-200",
        isExpanded ? "opacity-100" : "pointer-events-none opacity-0",
        className,
      )}
      {...props}
    >
      <div className="h-full p-2 pt-0">{children}</div>
    </div>
  )
}
