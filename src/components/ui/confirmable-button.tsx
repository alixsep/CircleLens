"use client"

import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"

import type { ButtonProps } from "@/components/ui/button"
import type { MouseEvent } from "react"

const CONFIRMABLE_BUTTON_TIMING = {
  LOCK_MS: 3000,
  TIMEOUT_MS: 6000,
} as const

type ConfirmableButtonProps = Omit<ButtonProps, "active" | "onClick"> & {
  confirmLabel: string
  confirmLockMs?: number
  confirmTimeoutMs?: number
  onConfirm: (event: MouseEvent<HTMLButtonElement>) => void
}

/**
 * Two-step destructive action button with a short lockout before confirmation.
 *
 * @remarks
 * The first click starts a countdown. A second click after the lockout confirms
 * the action; if the timeout expires, the button resets without calling
 * `onConfirm`.
 */
export function ConfirmableButton({
  children,
  className,
  confirmLabel,
  confirmLockMs = CONFIRMABLE_BUTTON_TIMING.LOCK_MS,
  confirmTimeoutMs = CONFIRMABLE_BUTTON_TIMING.TIMEOUT_MS,
  disabled,
  icon,
  onConfirm,
  ...props
}: ConfirmableButtonProps) {
  const [isConfirming, setIsConfirming] = useState(false)
  const [remainingMs, setRemainingMs] = useState(0)
  const intervalRef = useRef<number | null>(null)
  const lockRef = useRef<number | null>(null)
  const startedAtRef = useRef<number | null>(null)
  const timeoutRef = useRef<number | null>(null)
  const isLocked = isConfirming && remainingMs > confirmTimeoutMs - confirmLockMs
  const lockRemainingMs = Math.max(0, remainingMs - (confirmTimeoutMs - confirmLockMs))
  const lockRemainingSeconds = Math.max(1, Math.ceil(lockRemainingMs / 1000))

  useEffect(() => {
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current)
      if (lockRef.current) window.clearTimeout(lockRef.current)
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current)
    }
  }, [])

  const resetConfirmation = () => {
    if (intervalRef.current) window.clearInterval(intervalRef.current)
    if (lockRef.current) window.clearTimeout(lockRef.current)
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current)
    intervalRef.current = null
    lockRef.current = null
    startedAtRef.current = null
    timeoutRef.current = null
    setRemainingMs(0)
    setIsConfirming(false)
  }

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (disabled || isLocked) return

    if (isConfirming) {
      resetConfirmation()
      onConfirm(event)
      return
    }

    setIsConfirming(true)
    setRemainingMs(confirmTimeoutMs)
    startedAtRef.current = window.performance.now()
    intervalRef.current = window.setInterval(() => {
      if (!startedAtRef.current) return

      const elapsedMs = window.performance.now() - startedAtRef.current
      setRemainingMs(Math.max(0, confirmTimeoutMs - elapsedMs))
    }, 100)
    lockRef.current = window.setTimeout(() => {
      lockRef.current = null
    }, confirmLockMs)
    timeoutRef.current = window.setTimeout(resetConfirmation, confirmTimeoutMs)
  }

  return (
    <Button
      className={[
        "hover:bg-error/10 relative isolate overflow-hidden hover:text-white",
        isConfirming && !isLocked && "text-error! bg-error/8 hover:bg-error/12 hover:text-error!",
        isLocked &&
          "text-text-muted! cursor-not-allowed bg-[repeating-linear-gradient(135deg,rgba(119,119,119,0.18)_0_8px,rgba(119,119,119,0.08)_8px_16px)]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      disabled={disabled || isLocked}
      icon={isConfirming ? undefined : icon}
      onClick={handleClick}
      {...props}
    >
      {isConfirming && (
        <span
          className={[
            "animate-confirm-countdown pointer-events-none absolute inset-y-0 left-0 z-0",
            isLocked ? "bg-text-muted/20" : "bg-error/25",
          ]
            .filter(Boolean)
            .join(" ")}
          style={{ animationDuration: `${confirmTimeoutMs}ms` }}
          aria-hidden="true"
        />
      )}
      <span className="relative z-10 rtl:order-1">
        {isLocked ? `${confirmLabel} ${lockRemainingSeconds}` : children}
      </span>
    </Button>
  )
}
