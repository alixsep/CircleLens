import { cn } from "@/lib/utils"

type SegmentedControlProps<T> = {
  label: string
  showLabel?: boolean
  options: readonly { value: T; label: string }[]
  value: T
  className?: string
  onChange: (value: T) => void
}

export function SegmentedControl<T extends string | number>({
  label,
  showLabel,
  options,
  value,
  className,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("bg-shade-2 flex items-center rounded-lg p-0.5", className)}
    >
      {showLabel && (
        <span className="text-text-muted text-app-xs px-1.5" aria-hidden="true">
          {label}
        </span>
      )}
      {options.map(({ value: optionValue, label: optionLabel }) => (
        <button
          key={optionValue}
          type="button"
          role="radio"
          aria-checked={optionValue === value}
          className={cn(
            "text-text-muted hover:text-text-main text-app-xs flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-md px-1.5 font-medium tabular-nums transition-colors",
            optionValue === value && "bg-shade-4 text-text-main",
          )}
          onClick={() => onChange(optionValue)}
        >
          {optionLabel}
        </button>
      ))}
    </div>
  )
}
