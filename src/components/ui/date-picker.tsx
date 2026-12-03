"use client"

import { useId, useState } from "react"
import { useFormatter } from "next-intl"

import { CalendarDays } from "lucide-react"

import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { fromIsoDate, toIsoDate } from "@/lib/date"
import { cn } from "@/lib/utils"

type DatePickerProps = {
  label: string
  placeholder: string
  value?: string
  max?: string
  className?: string
  onChange: (value?: string) => void
}

export function DatePicker({
  label,
  placeholder,
  value,
  max,
  className,
  onChange,
}: DatePickerProps) {
  const id = useId()
  const format = useFormatter()
  const [open, setOpen] = useState(false)
  const selected = value ? fromIsoDate(value) : undefined
  const latest = max ? fromIsoDate(max) : undefined

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-labelledby={`${id}-label ${id}-value`}
        className={cn(
          "bg-shade-2 hover:bg-shade-3 data-[state=open]:bg-shade-3 focus-visible:outline-text-muted flex h-9 min-w-0 cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 text-start transition-colors focus-visible:outline",
          className,
        )}
      >
        <span id={`${id}-label`} hidden>
          {label}
        </span>
        <span id={`${id}-value`} className={cn("truncate", !selected && "text-text-muted")}>
          {selected ? format.dateTime(selected, { dateStyle: "medium" }) : placeholder}
        </span>
        <CalendarDays className="text-text-muted size-4 shrink-0" aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent>
        <Calendar
          mode="single"
          autoFocus
          selected={selected}
          defaultMonth={selected ?? latest}
          endMonth={latest}
          disabled={latest && { after: latest }}
          onSelect={(date) => {
            onChange(date && toIsoDate(date))
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
