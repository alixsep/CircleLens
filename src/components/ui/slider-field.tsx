import { useRef, useState } from "react"

interface SliderFieldProps {
  label: string
  value: number
  min: number
  max: number
  color?: string
  sliderId?: string
  onChange: (value: number) => void
}

/**
 * Integer slider for graph attributes, relationship strength, and leverage.
 *
 * @remarks
 * Pointer and keyboard changes are rounded to whole steps and clamped to the
 * configured range. The visual fill also clamps, so callers can pass
 * temporarily out-of-range values without breaking layout.
 */
export function SliderField({
  label,
  value,
  min,
  max,
  color = "var(--color-text-main)",
  sliderId,
  onChange,
}: SliderFieldProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)

  const percent = ((value - min) / (max - min)) * 100
  const clampedPercent = Math.min(Math.max(percent, 0), 100)
  const trackFillColor = `color-mix(in srgb, ${color} 50%, transparent)`
  const trackBackground =
    clampedPercent <= 0
      ? "var(--color-slider-track)"
      : clampedPercent >= 100
        ? trackFillColor
        : `linear-gradient(to right, ${trackFillColor} 0%, ${trackFillColor} ${clampedPercent}%, var(--color-slider-track) ${clampedPercent}%, var(--color-slider-track) 100%)`

  const setValue = (nextValue: number) => {
    onChange(Math.min(Math.max(Math.round(nextValue), min), max))
  }

  const updateValue = (clientX: number) => {
    if (!trackRef.current) return

    const rect = trackRef.current.getBoundingClientRect()
    const ratio = Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1)
    setValue(min + ratio * (max - min))
  }

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(true)
    e.currentTarget.setPointerCapture(e.pointerId)
    updateValue(e.clientX)
  }

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging) updateValue(e.clientX)
  }

  const endDrag = () => setDragging(false)

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    switch (e.key) {
      case "ArrowLeft":
      case "ArrowDown":
        e.preventDefault()
        setValue(value - 1)
        break
      case "ArrowRight":
      case "ArrowUp":
        e.preventDefault()
        setValue(value + 1)
        break
      case "Home":
        e.preventDefault()
        setValue(min)
        break
      case "End":
        e.preventDefault()
        setValue(max)
        break
    }
  }

  return (
    <div className="mb-4 w-full overflow-x-hidden last:mb-0">
      <div className="text-text-muted text-app-sm flex justify-between tracking-[0.5px] uppercase">
        <span style={{ color }}>{label}</span>
        <span className="font-bold" style={{ color }}>
          {value}
        </span>
      </div>

      <div
        id={sliderId}
        ref={trackRef}
        role="slider"
        aria-label={label}
        aria-orientation="horizontal"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${value}`}
        tabIndex={0}
        className="focus-visible:outline-text-muted relative flex h-6 w-full cursor-pointer touch-none items-center overflow-clip select-none focus-visible:outline focus-visible:outline-offset-2"
        onKeyDown={onKeyDown}
        onPointerDown={startDrag}
        onPointerMove={onMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {/* Track */}
        <div className="absolute h-1 w-full rounded" style={{ background: trackBackground }} />

        {/* Large hitbox */}
        <div
          className="pointer-events-none absolute z-1 flex h-8 w-8 -translate-x-1/2 touch-none items-center justify-center"
          style={{ left: `${clampedPercent}%` }}
        />

        {/*  Small thumb */}
        <div
          className="absolute h-3.5 w-2.5 rounded"
          style={{
            backgroundColor: color,
            left: `${clampedPercent}%`,
            transform: `translateX(-${clampedPercent}%)`,
          }}
        />
      </div>
    </div>
  )
}
