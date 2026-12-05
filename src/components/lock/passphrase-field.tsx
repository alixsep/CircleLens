"use client"

import { useId, useState } from "react"
import { useTranslations } from "next-intl"

import { Eye, EyeOff } from "lucide-react"

import { TextInput } from "@/components/ui/text-input"
import { cn } from "@/lib/utils"

import type { ComponentPropsWithoutRef } from "react"

type PassphraseFieldProps = Omit<ComponentPropsWithoutRef<"input">, "type" | "onChange"> & {
  label: string
  value: string
  error?: string | null
  hint?: string
  onChange: (value: string) => void
}

export function PassphraseField({ label, error, hint, onChange, ...props }: PassphraseFieldProps) {
  const t = useTranslations("Lock")
  const id = useId()
  const [visible, setVisible] = useState(false)
  const message = error ?? hint
  const Icon = visible ? EyeOff : Eye

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-text-muted text-app-sm">
        {label}
      </label>
      <div className="relative">
        <TextInput
          id={id}
          type={visible ? "text" : "password"}
          spellCheck={false}
          className="w-full pe-10 [unicode-bidi:plaintext]"
          aria-invalid={Boolean(error)}
          aria-describedby={message ? `${id}-message` : undefined}
          onChange={(event) => onChange(event.target.value)}
          {...props}
        />
        <button
          type="button"
          className="text-text-muted hover:text-text-main absolute inset-e-0 top-0 grid size-9 cursor-pointer place-items-center transition-colors"
          aria-label={t(visible ? "hide" : "show")}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          <Icon className="size-4" aria-hidden="true" />
        </button>
      </div>
      {message && (
        <p
          id={`${id}-message`}
          className={cn("text-app-xs", error ? "text-error" : "text-text-muted")}
        >
          {message}
        </p>
      )}
    </div>
  )
}
