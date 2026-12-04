"use client"

import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import type { ButtonProps } from "@/components/ui/button"

const LOCK_MS = 3000
const TIMEOUT_MS = 6000
const TICK_MS = 100

type ConfirmableButtonProps = Omit<ButtonProps, "active" | "onClick"> & {
  confirmLabel: string
  onConfirm: () => void
}

/** The first click arms a countdown; confirming is locked out briefly so it can't be a double-click. */
export function ConfirmableButton({
  children,
  className,
  confirmLabel,
  disabled,
  icon,
  onConfirm,
  ...props
}: ConfirmableButtonProps) {
  const [armedAt, setArmedAt] = useState<number | null>(null)
  const [now, setNow] = useState(0)
  const elapsedMs = armedAt === null ? 0 : now - armedAt
  const isConfirming = armedAt !== null
  const isLocked = isConfirming && elapsedMs < LOCK_MS

  useEffect(() => {
    if (armedAt === null) return

    const timer = setInterval(() => {
      const time = performance.now()
      if (time - armedAt >= TIMEOUT_MS) setArmedAt(null)
      else setNow(time)
    }, TICK_MS)

    return () => clearInterval(timer)
  }, [armedAt])

  const handleClick = () => {
    if (isConfirming) {
      setArmedAt(null)
      onConfirm()
      return
    }

    const time = performance.now()
    setArmedAt(time)
    setNow(time)
  }

  return (
    <Button
      className={cn(
        "hover:bg-error/10 relative isolate overflow-hidden hover:text-white",
        isConfirming && !isLocked && "text-error! bg-error/8 hover:bg-error/12 hover:text-error!",
        isLocked &&
          "text-text-muted! cursor-not-allowed bg-[repeating-linear-gradient(135deg,rgba(119,119,119,0.18)_0_8px,rgba(119,119,119,0.08)_8px_16px)]",
        className,
      )}
      disabled={disabled || isLocked}
      icon={isConfirming ? undefined : icon}
      onClick={handleClick}
      {...props}
    >
      {isConfirming && (
        <span
          className={cn(
            "animate-confirm-countdown pointer-events-none absolute inset-y-0 left-0 z-0",
            isLocked ? "bg-text-muted/20" : "bg-error/25",
          )}
          style={{ animationDuration: `${TIMEOUT_MS}ms` }}
          aria-hidden="true"
        />
      )}
      <span className="relative z-10 rtl:order-1">
        {isLocked ? `${confirmLabel} ${Math.ceil((LOCK_MS - elapsedMs) / 1000)}` : children}
      </span>
    </Button>
  )
}
