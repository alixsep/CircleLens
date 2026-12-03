import { useTranslations } from "next-intl"

import { useToday } from "@/components/graph/use-today"
import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/ui/date-picker"

type ContactFieldProps = {
  value?: string
  onChange: (lastContact?: string) => void
}

export function ContactField({ value, onChange }: ContactFieldProps) {
  const t = useTranslations("Graph")
  const today = useToday()

  return (
    <div className="flex gap-1.5">
      <DatePicker
        label={t("lastContact")}
        placeholder={t("contactUnlogged")}
        className="flex-1"
        value={value}
        max={today}
        onChange={onChange}
      />
      <Button onClick={() => onChange(today)}>{t("contactToday")}</Button>
    </div>
  )
}
