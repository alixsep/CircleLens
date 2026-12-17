"use client"

import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

import type { ButtonProps } from "@/components/ui/button"
import type { ReactNode } from "react"

const LOCK_MS = 3000
const TIMEOUT_MS = 6000
const TICK_MS = 100

type ConfirmableProps = {
  children: ReactNode
  confirmLabel: string
  icon?: ReactNode
  onConfirm: () => void
}

/** The first press arms a countdown; confirming is locked out briefly so it can't be a double-click. */
function useConfirmation(onConfirm: () => void) {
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

  const press = () => {
    if (isConfirming) {
      setArmedAt(null)
      onConfirm()
      return
    }

    const time = performance.now()
    setArmedAt(time)
    setNow(time)
  }

  return {
    isConfirming,
    isLocked,
    press,
    className: cn(
      "relative isolate overflow-hidden",
      isConfirming && !isLocked && "text-error! bg-error/8",
      isLocked &&
        "text-text-muted! cursor-not-allowed bg-[repeating-linear-gradient(135deg,rgba(119,119,119,0.18)_0_8px,rgba(119,119,119,0.08)_8px_16px)]",
    ),
    secondsLeft: Math.ceil((LOCK_MS - elapsedMs) / 1000),
  }
}

function ConfirmationLabel({
  confirmation: { isConfirming, isLocked, secondsLeft },
  confirmLabel,
  children,
}: {
  confirmation: ReturnType<typeof useConfirmation>
  confirmLabel: string
  children: ReactNode
}) {
  return (
    <>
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
        {isLocked ? `${confirmLabel} ${secondsLeft}` : children}
      </span>
    </>
  )
}

export function ConfirmableButton({
  children,
  className,
  confirmLabel,
  disabled,
  icon,
  onConfirm,
  ...props
}: Omit<ButtonProps, "active" | "onClick"> & ConfirmableProps) {
  const confirmation = useConfirmation(onConfirm)

  return (
    <Button
      className={cn(
        "hover:bg-error/10 hover:text-white",
        confirmation.className,
        confirmation.isConfirming && "hover:bg-error/12 hover:text-error!",
        className,
      )}
      disabled={disabled || confirmation.isLocked}
      icon={confirmation.isConfirming ? undefined : icon}
      onClick={confirmation.press}
      {...props}
    >
      <ConfirmationLabel confirmation={confirmation} confirmLabel={confirmLabel}>
        {children}
      </ConfirmationLabel>
    </Button>
  )
}

export function ConfirmableMenuItem({ children, confirmLabel, icon, onConfirm }: ConfirmableProps) {
  const confirmation = useConfirmation(onConfirm)

  return (
    <DropdownMenuItem
      aria-disabled={confirmation.isLocked}
      className={cn(
        "data-highlighted:bg-error/10 data-highlighted:text-white",
        confirmation.className,
        confirmation.isConfirming && "data-highlighted:bg-error/12",
      )}
      onSelect={(event) => {
        if (!confirmation.isConfirming || confirmation.isLocked) event.preventDefault()
        if (!confirmation.isLocked) confirmation.press()
      }}
    >
      {!confirmation.isConfirming && icon}
      <ConfirmationLabel confirmation={confirmation} confirmLabel={confirmLabel}>
        {children}
      </ConfirmationLabel>
    </DropdownMenuItem>
  )
}
