"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"

import { Magnet } from "lucide-react"

import { IconButton } from "@/components/ui/icon-button"
import { DEFAULT_ANALYSIS_WEIGHTS, GOAL_METRICS, GOALS } from "@/lib/graph/analysis"
import { ATTRIBUTE_COLORS } from "@/lib/graph/canvas/config"
import { cn } from "@/lib/utils"

import type { AnalysisWeights, Goal } from "@/lib/graph/analysis"
import type { KeyboardEvent, PointerEvent } from "react"

const SIZE = { width: 240, height: 170 }
const CORNERS = {
  wealth: { x: 20, y: 166, gradient: { cx: 0, cy: 1, r: 1.1, opacity: 0.88 } },
  social: { x: 220, y: 166, gradient: { cx: 1, cy: 1, r: 1.1, opacity: 0.88 } },
  status: { x: 120, y: 4, gradient: { cx: 0.5, cy: 0, r: 1.05, opacity: 0.9 } },
} as const satisfies Record<Goal, unknown>
const OUTLINE = GOALS.map((goal) => `${CORNERS[goal].x},${CORNERS[goal].y}`).join(" ")
const SNAP_UNITS = 12
const KEY_STEP = 10
const COMMIT_DELAY_MS = 80

const ARROW_STEPS: Record<string, [number, number]> = {
  ArrowLeft: [-KEY_STEP, 0],
  ArrowRight: [KEY_STEP, 0],
  ArrowUp: [0, -KEY_STEP],
  ArrowDown: [0, KEY_STEP],
}

function weightsToPoint(weights: AnalysisWeights) {
  return {
    x: GOALS.reduce((sum, goal) => sum + CORNERS[goal].x * weights[goal], 0),
    y: GOALS.reduce((sum, goal) => sum + CORNERS[goal].y * weights[goal], 0),
  }
}

function pointToWeights(x: number, y: number): AnalysisWeights {
  const { wealth: a, social: b, status: c } = CORNERS
  const area = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y)
  const rawWealth = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / area
  const rawSocial = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / area
  const wealth = Math.max(0, rawWealth)
  const social = Math.max(0, rawSocial)
  const status = Math.max(0, 1 - rawWealth - rawSocial)
  const sum = wealth + social + status || 1

  return { wealth: wealth / sum, social: social / sum, status: status / sum }
}

/** Rounds to twelfths, handing leftover units to the largest remainders so the total stays 100%. */
function snapAnalysisWeights(weights: AnalysisWeights): AnalysisWeights {
  const exact = GOALS.map((goal) => weights[goal] * SNAP_UNITS)
  const units = exact.map(Math.floor)
  const byRemainder = GOALS.map((_, index) => index).sort(
    (a, b) => (exact[b] % 1) - (exact[a] % 1) || a - b,
  )

  byRemainder
    .slice(0, SNAP_UNITS - units.reduce((sum, unit) => sum + unit, 0))
    .forEach((index) => (units[index] += 1))

  return Object.fromEntries(
    GOALS.map((goal, index) => [goal, units[index] / SNAP_UNITS]),
  ) as AnalysisWeights
}

export function PreferenceTriangle({
  value,
  onChange,
}: {
  value: AnalysisWeights
  onChange: (weights: AnalysisWeights) => void
}) {
  const t = useTranslations("Analysis")
  const [snapping, setSnapping] = useState(true)
  const [preview, setPreview] = useState<AnalysisWeights | null>(null)
  const commitTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const shown = preview ?? value
  const point = weightsToPoint(shown)
  const percent = (goal: Goal) => Math.round(shown[goal] * 100)
  const percentages = {
    wealth: percent("wealth"),
    social: percent("social"),
    status: percent("status"),
  }

  useEffect(() => () => clearTimeout(commitTimer.current), [])

  const commit = (weights: AnalysisWeights) => {
    clearTimeout(commitTimer.current)
    setPreview(null)
    onChange(weights)
  }

  const snap = (weights: AnalysisWeights) => (snapping ? snapAnalysisWeights(weights) : weights)

  const drag = (event: PointerEvent<SVGSVGElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return

    const rect = event.currentTarget.getBoundingClientRect()
    const next = snap(
      pointToWeights(
        ((event.clientX - rect.left) / rect.width) * SIZE.width,
        ((event.clientY - rect.top) / rect.height) * SIZE.height,
      ),
    )

    setPreview(next)
    clearTimeout(commitTimer.current)
    commitTimer.current = setTimeout(() => commit(next), COMMIT_DELAY_MS)
  }

  const release = () => {
    if (preview) commit(preview)
  }

  const handleKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    const step = ARROW_STEPS[event.key]
    if (!step && event.key !== "Home") return

    event.preventDefault()
    commit(
      step
        ? snap(pointToWeights(point.x + step[0], point.y + step[1]))
        : snap(DEFAULT_ANALYSIS_WEIGHTS),
    )
  }

  const toggleSnapping = () => {
    clearTimeout(commitTimer.current)
    setPreview(null)
    setSnapping(!snapping)
    if (!snapping) onChange(snapAnalysisWeights(shown))
  }

  const label = (goal: Goal) => (
    <span style={{ color: ATTRIBUTE_COLORS[GOAL_METRICS[goal]] }} dir="auto">
      {t(`${goal}Label`)}
    </span>
  )

  return (
    <div className="flex h-full min-h-55 flex-col p-3 pt-0">
      <div className="mb-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-text-main text-app-md min-w-0 font-semibold">
            {t("preferenceTitle")}
          </h3>
          <IconButton
            icon={Magnet}
            iconClassName="size-3.5"
            label={t("snapToTwelfths")}
            aria-pressed={snapping}
            className={cn(
              "bg-shade-2 focus-visible:bg-shade-3",
              snapping && "bg-shade-4 text-text-main",
            )}
            onClick={toggleSnapping}
          />
        </div>
        <p className="text-text-muted text-app-xs mt-0.5 leading-relaxed">{t("preferenceHelp")}</p>
      </div>

      <div className="mx-auto flex min-h-0 w-full max-w-58 flex-1 flex-col" dir="ltr">
        <div className="text-app-xs flex items-baseline justify-center gap-1">
          {label("status")}
          <span className="text-text-muted tabular-nums">{percentages.status}%</span>
        </div>

        <svg
          viewBox={`0 0 ${SIZE.width} ${SIZE.height}`}
          role="application"
          tabIndex={0}
          aria-label={t("preferenceAriaLabel", percentages)}
          className="mx-auto min-h-0 w-full flex-1 touch-none overflow-visible focus:outline-none"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId)
            drag(event)
          }}
          onPointerMove={drag}
          onPointerUp={release}
          onPointerCancel={release}
          onKeyDown={handleKeyDown}
        >
          <defs>
            {GOALS.map((goal) => {
              const { cx, cy, r, opacity } = CORNERS[goal].gradient
              const color = ATTRIBUTE_COLORS[GOAL_METRICS[goal]]

              return (
                <radialGradient key={goal} id={`analysis-${goal}-gradient`} cx={cx} cy={cy} r={r}>
                  <stop offset="0" stopColor={color} stopOpacity={opacity} />
                  <stop offset="1" stopColor={color} stopOpacity="0" />
                </radialGradient>
              )
            })}
          </defs>

          <polygon points={OUTLINE} fill="#101010" />
          {GOALS.map((goal) => (
            <polygon key={goal} points={OUTLINE} fill={`url(#analysis-${goal}-gradient)`} />
          ))}
          <polygon points={OUTLINE} fill="none" stroke="#ffffff18" />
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
            {label("wealth")}
          </span>
          <span className="flex items-baseline gap-1">
            {label("social")}
            <span className="text-text-muted tabular-nums">{percentages.social}%</span>
          </span>
        </div>
      </div>
    </div>
  )
}
