"use client"

import { useTranslations } from "next-intl"

import { ChevronDown } from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useDirection } from "@/i18n/use-direction"
import { CADENCES } from "@/lib/graph/analysis"
import { cn } from "@/lib/utils"

const CHOICES = { auto: undefined, ...CADENCES }
type Choice = keyof typeof CHOICES
const KEYS = Object.keys(CHOICES) as Choice[]

type CadencePickerProps = {
  value?: number
  className?: string
  onChange: (cadence?: number) => void
}

export function CadencePicker({ value, className, onChange }: CadencePickerProps) {
  const t = useTranslations("Graph")
  const actT = useTranslations("Act")
  const direction = useDirection()
  const selected = KEYS.find((key) => CHOICES[key] === value)
  const label = selected ? t(`cadences.${selected}`) : actT("facts.every", { value: value ?? 0 })

  return (
    <DropdownMenu dir={direction}>
      <DropdownMenuTrigger
        className={cn(
          "bg-shade-2 hover:bg-shade-3 data-[state=open]:bg-shade-3 focus-visible:outline-text-muted flex h-9 w-full min-w-0 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-2.5 text-start transition-colors focus-visible:outline",
          className,
        )}
      >
        <span className="text-text-muted truncate">{t("keepInTouch")}</span>
        <span className="ms-auto truncate">{label}</span>
        <ChevronDown className="text-text-muted size-4 shrink-0" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-(--radix-dropdown-menu-trigger-width)">
        <DropdownMenuRadioGroup
          value={selected ?? ""}
          onValueChange={(key) => onChange(CHOICES[key as Choice])}
        >
          {KEYS.map((key) => (
            <DropdownMenuRadioItem key={key} value={key}>
              {t(`cadences.${key}`)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
