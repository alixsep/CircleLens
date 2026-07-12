"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"

import { Magnet } from "lucide-react"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { ATTRIBUTE_COLORS } from "@/lib/graph/canvas/config"
import { cn } from "@/lib/utils"

import type { AnalysisWeights } from "@/lib/graph/analysis"
import type { KeyboardEvent, PointerEvent } from "react"

const TRIANGLE = {
  wealth: { x: 20, y: 166 },
  social: { x: 220, y: 166 },
  status: { x: 120, y: 4 },
} as const
const POINTER_UPDATE_DEBOUNCE_MS = 80

function weightsToPoint(weights: AnalysisWeights) {
  return {
    x:
      TRIANGLE.wealth.x * weights.wealth +
      TRIANGLE.social.x * weights.social +
      TRIANGLE.status.x * weights.status,
    y:
      TRIANGLE.wealth.y * weights.wealth +
      TRIANGLE.social.y * weights.social +
      TRIANGLE.status.y * weights.status,
  }
}

function pointToWeights(x: number, y: number): AnalysisWeights {
  const { wealth, social, status } = TRIANGLE
  const denominator =
    (social.y - status.y) * (wealth.x - status.x) + (status.x - social.x) * (wealth.y - status.y)
  const wealthWeight =
    ((social.y - status.y) * (x - status.x) + (status.x - social.x) * (y - status.y)) / denominator
  const socialWeight =
    ((status.y - wealth.y) * (x - status.x) + (wealth.x - status.x) * (y - status.y)) / denominator
  const statusWeight = 1 - wealthWeight - socialWeight
  const clamped = {
    wealth: Math.max(0, wealthWeight),
    social: Math.max(0, socialWeight),
    status: Math.max(0, statusWeight),
  }
  const sum = clamped.wealth + clamped.social + clamped.status || 1

  return {
    wealth: clamped.wealth / sum,
    social: clamped.social / sum,
    status: clamped.status / sum,
  }
}

/** Rounds barycentric weights to twelfth steps while preserving a total of 100%. */
export function snapAnalysisWeights(weights: AnalysisWeights): AnalysisWeights {
  const SNAP_UNITS = 12
  const entries = (["wealth", "social", "status"] as const).map((key, index) => {
    const exactUnits = weights[key] * SNAP_UNITS
    return { key, index, units: Math.floor(exactUnits), remainder: exactUnits % 1 }
  })
  let remainingUnits = SNAP_UNITS - entries.reduce((sum, entry) => sum + entry.units, 0)
  const rankedEntries = [...entries].sort((a, b) => b.remainder - a.remainder || a.index - b.index)

  rankedEntries.forEach((entry) => {
    if (remainingUnits <= 0) return
    entry.units += 1
    remainingUnits -= 1
  })

  return Object.fromEntries(
    entries.map((entry) => [entry.key, entry.units / SNAP_UNITS]),
  ) as AnalysisWeights
}

/** Barycentric goal-weight input for wealth, social/romantic, and status priorities. */
export function PreferenceTriangle({
  value,
  onChange,
}: {
  value: AnalysisWeights
  onChange: (weights: AnalysisWeights) => void
}) {
  const t = useTranslations("Analysis")
  const [dragging, setDragging] = useState(false)
  const [snapping, setSnapping] = useState(true)
  const [pointerPreview, setPointerPreview] = useState<AnalysisWeights | null>(null)
  const pendingPointerValueRef = useRef<AnalysisWeights | null>(null)
  const pointerUpdateTimeoutRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (pointerUpdateTimeoutRef.current) {
        window.clearTimeout(pointerUpdateTimeoutRef.current)
      }
    }
  }, [])

  const getNextWeights = (weights: AnalysisWeights) =>
    snapping ? snapAnalysisWeights(weights) : weights

  const clearPendingPointerUpdate = () => {
    if (pointerUpdateTimeoutRef.current) {
      window.clearTimeout(pointerUpdateTimeoutRef.current)
      pointerUpdateTimeoutRef.current = null
    }
  }

  const commitPointerValue = () => {
    const pendingValue = pendingPointerValueRef.current
    if (!pendingValue) return

    clearPendingPointerUpdate()
    pendingPointerValueRef.current = null
    onChange(pendingValue)
    setPointerPreview(null)
  }

  const applyWeights = (weights: AnalysisWeights, debounced = false) => {
    const nextWeights = getNextWeights(weights)

    if (!debounced) {
      clearPendingPointerUpdate()
      pendingPointerValueRef.current = null
      setPointerPreview(null)
      onChange(nextWeights)
      return
    }

    setPointerPreview(nextWeights)
    pendingPointerValueRef.current = nextWeights
    clearPendingPointerUpdate()
    pointerUpdateTimeoutRef.current = window.setTimeout(
      commitPointerValue,
      POINTER_UPDATE_DEBOUNCE_MS,
    )
  }

  const displayValue = pointerPreview ?? value
  const point = weightsToPoint(displayValue)

  const updateFromPointer = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * 240
    const y = ((event.clientY - rect.top) / rect.height) * 170
    applyWeights(pointToWeights(x, y), true)
  }

  const handlePointerDown = (event: PointerEvent<SVGSVGElement>) => {
    setDragging(true)
    event.currentTarget.setPointerCapture(event.pointerId)
    updateFromPointer(event)
  }

  const handleKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    const step = 10
    let nextPoint = point

    switch (event.key) {
      case "ArrowLeft":
        nextPoint = { x: point.x - step, y: point.y }
        break
      case "ArrowRight":
        nextPoint = { x: point.x + step, y: point.y }
        break
      case "ArrowUp":
        nextPoint = { x: point.x, y: point.y - step }
        break
      case "ArrowDown":
        nextPoint = { x: point.x, y: point.y + step }
        break
      case "Home":
        nextPoint = weightsToPoint({ wealth: 1 / 3, social: 1 / 3, status: 1 / 3 })
        break
      default:
        return
    }

    event.preventDefault()
    applyWeights(pointToWeights(nextPoint.x, nextPoint.y))
  }

  const toggleSnapping = () => {
    const nextSnapping = !snapping
    const nextValue = nextSnapping ? snapAnalysisWeights(displayValue) : displayValue
    clearPendingPointerUpdate()
    pendingPointerValueRef.current = null
    setSnapping(nextSnapping)
    setPointerPreview(null)
    if (nextSnapping) onChange(nextValue)
  }

  const percentages = {
    wealth: Math.round(displayValue.wealth * 100),
    social: Math.round(displayValue.social * 100),
    status: Math.round(displayValue.status * 100),
  }

  return (
    <div className="flex h-full min-h-55 flex-col p-3 pt-0">
      <div className="mb-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-text-main text-app-md min-w-0 font-semibold">
            {t("preferenceTitle")}
          </h3>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={t("snapToTwelfths")}
                aria-pressed={snapping}
                className={cn(
                  "text-text-muted hover:text-text-main bg-shade-2 hover:bg-shade-3 focus-visible:bg-shade-3 shrink-0 cursor-pointer rounded-lg p-1.5 transition-colors focus-visible:outline-none",
                  snapping && "bg-shade-4 text-text-main",
                )}
                onClick={toggleSnapping}
              >
                <Magnet className="size-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent>{t("snapToTwelfths")}</TooltipContent>
          </Tooltip>
        </div>
        <p className="text-text-muted text-app-xs mt-0.5 leading-relaxed">{t("preferenceHelp")}</p>
      </div>

      <div className="mx-auto flex min-h-0 w-full max-w-58 flex-1 flex-col" dir="ltr">
        <div className="text-app-xs flex items-baseline justify-center gap-1">
          <span style={{ color: ATTRIBUTE_COLORS.S }} dir="auto">
            {t("statusLabel")}
          </span>
          <span className="text-text-muted tabular-nums">{percentages.status}%</span>
        </div>

        <svg
          viewBox="0 0 240 170"
          role="application"
          tabIndex={0}
          aria-label={t("preferenceAriaLabel", percentages)}
          className="mx-auto min-h-0 w-full flex-1 touch-none overflow-visible focus:outline-none"
          onPointerDown={handlePointerDown}
          onPointerMove={(event) => dragging && updateFromPointer(event)}
          onPointerUp={() => {
            commitPointerValue()
            setDragging(false)
          }}
          onPointerCancel={() => {
            commitPointerValue()
            setDragging(false)
          }}
          onKeyDown={handleKeyDown}
        >
          <defs>
            <radialGradient id="analysis-wealth-gradient" cx="0" cy="1" r="1.1">
              <stop offset="0" stopColor={ATTRIBUTE_COLORS.W} stopOpacity="0.88" />
              <stop offset="1" stopColor={ATTRIBUTE_COLORS.W} stopOpacity="0" />
            </radialGradient>
            <radialGradient id="analysis-social-gradient" cx="1" cy="1" r="1.1">
              <stop offset="0" stopColor={ATTRIBUTE_COLORS.R} stopOpacity="0.88" />
              <stop offset="1" stopColor={ATTRIBUTE_COLORS.R} stopOpacity="0" />
            </radialGradient>
            <radialGradient id="analysis-status-gradient" cx="0.5" cy="0" r="1.05">
              <stop offset="0" stopColor={ATTRIBUTE_COLORS.S} stopOpacity="0.9" />
              <stop offset="1" stopColor={ATTRIBUTE_COLORS.S} stopOpacity="0" />
            </radialGradient>
          </defs>

          <polygon points="120,4 20,166 220,166" fill="#101010" />
          <polygon points="120,4 20,166 220,166" fill="url(#analysis-wealth-gradient)" />
          <polygon points="120,4 20,166 220,166" fill="url(#analysis-social-gradient)" />
          <polygon points="120,4 20,166 220,166" fill="url(#analysis-status-gradient)" />
          <polygon points="120,4 20,166 220,166" fill="none" stroke="#ffffff18" />
          <line x1="120" y1="4" x2="120" y2="166" stroke="#ffffff0b" />
          <line x1="20" y1="166" x2="170" y2="85" stroke="#ffffff0b" />
          <line x1="220" y1="166" x2="70" y2="85" stroke="#ffffff0b" />

          <circle cx={point.x} cy={point.y} r="10" fill="#050505" opacity="0.58" />
          <circle cx={point.x} cy={point.y} r="5.5" fill="#fff" />
          <circle
            cx={point.x}
            cy={point.y}
            r="5.5"
            fill="none"
            stroke="#ffffff66"
            strokeWidth="7"
          />
        </svg>

        <div className="text-app-xs flex items-baseline justify-between gap-2">
          <span className="flex items-baseline gap-1">
            <span className="text-text-muted tabular-nums">{percentages.wealth}%</span>
            <span style={{ color: ATTRIBUTE_COLORS.W }} dir="auto">
              {t("wealthLabel")}
            </span>
          </span>
          <span className="flex items-baseline gap-1">
            <span style={{ color: ATTRIBUTE_COLORS.R }} dir="auto">
              {t("socialLabel")}
            </span>
            <span className="text-text-muted tabular-nums">{percentages.social}%</span>
          </span>
        </div>
      </div>
    </div>
  )
}
