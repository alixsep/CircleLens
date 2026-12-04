import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"

import type { ComponentProps, ComponentPropsWithoutRef, ReactNode } from "react"

type ButtonStyle = { active?: boolean; fullWidth?: boolean; icon?: ReactNode }

function buttonClassName({ active, fullWidth }: ButtonStyle, className?: string) {
  return cn(
    "text-text-main bg-shade-2 hover:bg-shade-3 focus-visible:outline-text-muted text-app-md tracking-control inline-flex h-9 min-h-0 w-auto cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-center font-sans leading-normal font-normal uppercase shadow-none transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2",
    active && "bg-text-main text-shade-0 hover:bg-text-main/90",
    fullWidth && "w-full",
    className,
  )
}

function ButtonIcon({ icon }: { icon: ReactNode }) {
  return icon && <span className="relative z-10 inline-flex shrink-0 rtl:order-2">{icon}</span>
}

export type ButtonProps = ComponentPropsWithoutRef<"button"> & ButtonStyle

export function Button({ active, fullWidth, icon, className, children, ...props }: ButtonProps) {
  return (
    <button className={buttonClassName({ active, fullWidth }, className)} {...props}>
      <ButtonIcon icon={icon} />
      {children}
    </button>
  )
}

export function ButtonLink({ className, ...props }: ComponentProps<typeof Link>) {
  return <Link className={buttonClassName({}, className)} {...props} />
}
