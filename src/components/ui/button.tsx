import { cloneElement, isValidElement } from "react"

import { Link } from "@/i18n/navigation"

import type { ComponentPropsWithoutRef } from "react"
import type { ComponentProps } from "react"
import type { ReactNode } from "react"

/** Visual options shared by button and localized-link button variants. */
export type ButtonStyleOptions = {
  active?: boolean
  className?: string
  fullWidth?: boolean
  icon?: ReactNode
}

const baseButtonClassName =
  "text-text-main bg-shade-2 hover:bg-shade-3 focus-visible:outline-text-muted text-app-md tracking-control inline-flex h-9 min-h-0 w-auto cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-center font-sans leading-normal font-normal uppercase shadow-none transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2"

const buttonIconClassName = "relative z-10 inline shrink-0 rtl:order-2"

function cx(...classNames: Array<string | false | null | undefined>) {
  return classNames.filter(Boolean).join(" ")
}

function renderButtonIcon(icon: ReactNode) {
  if (!icon) return null

  if (isValidElement<{ className?: string }>(icon)) {
    return cloneElement(icon, {
      className: cx(buttonIconClassName, icon.props.className),
    })
  }

  return <span className={buttonIconClassName}>{icon}</span>
}

/**
 * Builds the shared CircleLens button class list.
 *
 * @example
 * getButtonClassName({ active: true, fullWidth: true })
 */
export function getButtonClassName({ active, className, fullWidth }: ButtonStyleOptions = {}) {
  return cx(
    baseButtonClassName,
    active && "bg-text-main text-shade-0 hover:bg-text-main/90",
    fullWidth && "w-full",
    className,
  )
}

/** Native button props plus the shared CircleLens visual options. */
export type ButtonProps = ComponentPropsWithoutRef<"button"> & ButtonStyleOptions

/** Styled command button with optional active, full-width, and icon states. */
export function Button({ active, children, className, fullWidth, icon, ...props }: ButtonProps) {
  return (
    <button className={getButtonClassName({ active, className, fullWidth })} {...props}>
      {renderButtonIcon(icon)}
      {children}
    </button>
  )
}

type ButtonLinkProps = ComponentProps<typeof Link> & ButtonStyleOptions

/** Localized navigation link rendered with the same styling contract as `Button`. */
export function ButtonLink({
  active,
  children,
  className,
  fullWidth,
  icon,
  ...props
}: ButtonLinkProps) {
  return (
    <Link className={getButtonClassName({ active, className, fullWidth })} {...props}>
      {renderButtonIcon(icon)}
      {children}
    </Link>
  )
}
