import type { KeyboardEvent, PointerEvent } from "react"

type SliderFieldProps = {
  label: string
  value: number
  min: number
  max: number
  color?: string
  onChange: (value: number) => void
}

export function SliderField({
  label,
  value,
  min,
  max,
  color = "var(--color-text-main)",
  onChange,
}: SliderFieldProps) {
  const percent = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))
  const fill = `color-mix(in srgb, ${color} 50%, transparent)`
  const keySteps: Record<string, number> = {
    ArrowLeft: value - 1,
    ArrowDown: value - 1,
    ArrowRight: value + 1,
    ArrowUp: value + 1,
    Home: min,
    End: max,
  }

  const commit = (next: number) => onChange(Math.min(max, Math.max(min, Math.round(next))))

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return

    const rect = event.currentTarget.getBoundingClientRect()
    commit(min + ((event.clientX - rect.left) / rect.width) * (max - min))
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!(event.key in keySteps)) return

    event.preventDefault()
    commit(keySteps[event.key])
  }

  return (
    <div className="mb-4 w-full overflow-x-hidden last:mb-0">
      <div
        className="text-app-sm flex justify-between tracking-[0.5px] uppercase"
        style={{ color }}
      >
        <span>{label}</span>
        <span className="font-bold">{value}</span>
      </div>

      <div
        role="slider"
        aria-label={label}
        aria-orientation="horizontal"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        tabIndex={0}
        className="focus-visible:outline-text-muted relative flex h-6 w-full cursor-pointer touch-none items-center overflow-clip select-none focus-visible:outline focus-visible:outline-offset-2"
        onKeyDown={handleKeyDown}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          drag(event)
        }}
        onPointerMove={drag}
      >
        <div
          className="absolute h-1 w-full rounded"
          style={{
            background: `linear-gradient(to right, ${fill} ${percent}%, var(--color-slider-track) ${percent}%)`,
          }}
        />
        <div
          className="absolute h-3.5 w-2.5 rounded"
          style={{
            backgroundColor: color,
            left: `${percent}%`,
            transform: `translateX(-${percent}%)`,
          }}
        />
      </div>
    </div>
  )
}
