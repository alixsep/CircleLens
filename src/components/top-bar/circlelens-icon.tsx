"use client"

import { useId } from "react"

import type { SVGProps } from "react"

type CircleLensIconProps = SVGProps<SVGSVGElement> & {
  showBackground?: boolean
  title?: string
  animateIntro?: boolean
}

/**
 * CircleLens brand mark shared by the app chrome and loading splash.
 *
 * @remarks
 * Filter ids are derived from `useId` so multiple icons can render on the same
 * page without SVG definition collisions.
 */
export function CircleLensIcon({
  showBackground = true,
  title = "CircleLens",
  animateIntro = false,
  ...props
}: CircleLensIconProps) {
  const glowId = `circlelens-icon-glow-${useId().replace(/:/g, "")}`

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="64"
      height="64"
      viewBox="0 0 64 64"
      role="img"
      aria-label={title}
      {...props}
    >
      <defs>
        <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="1.25" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {showBackground && <rect width="64" height="64" rx="14" fill="#050505" />}

      <g className="circlelens-icon-rings" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="32" cy="32" r="24" stroke="#ffffff22" strokeWidth="3" />
        <circle cx="32" cy="32" r="18" stroke="#ffffff22" strokeWidth="3" />
        <circle cx="32" cy="32" r="12" stroke="#ffffff22" strokeWidth="3" />

        <path
          className={animateIntro ? "animate-loading-logo-settle" : undefined}
          d="M44 11.22 A24 24 0 1 0 44 52.78"
          stroke="#6aaae9"
          strokeWidth="3"
          style={animateIntro ? { strokeDasharray: 128, strokeDashoffset: 128 } : undefined}
        />
        <path
          className={
            animateIntro ? "animate-loading-logo-settle [animation-delay:120ms]" : undefined
          }
          d="M41 16.41 A18 18 0 1 0 41 47.59"
          stroke="#f4a261"
          strokeWidth="3"
          style={animateIntro ? { strokeDasharray: 96, strokeDashoffset: 96 } : undefined}
        />
        <path
          className={
            animateIntro ? "animate-loading-logo-settle [animation-delay:240ms]" : undefined
          }
          d="M38 21.61 A12 12 0 1 0 38 42.39"
          stroke="#e6398a"
          strokeWidth="3"
          style={animateIntro ? { strokeDasharray: 64, strokeDashoffset: 64 } : undefined}
        />
      </g>

      <g className="circlelens-icon-lens" filter={`url(#${glowId})`}>
        <circle
          className={animateIntro ? "animate-loading-lens-settle opacity-0" : undefined}
          cx="32"
          cy="32"
          r="7"
          fill="#1a1a1a"
          stroke="#333333"
          strokeWidth="1.5"
        />
        <path
          className={
            animateIntro
              ? "animate-loading-handle-appear-disappear opacity-0"
              : "circlelens-icon-handle"
          }
          d="M38.06 35.5 L47.59 41"
          fill="none"
          stroke="#333333"
          strokeWidth="1.5"
          strokeLinecap="round"
          style={animateIntro ? { strokeDasharray: 12, strokeDashoffset: 12 } : undefined}
        />
      </g>
    </svg>
  )
}
