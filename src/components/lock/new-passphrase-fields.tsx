"use client"

import { useTranslations } from "next-intl"

import { PassphraseField } from "@/components/lock/passphrase-field"
import { PASSPHRASE_MIN_LENGTH } from "@/lib/vault"

import type { NewPassphraseError } from "@/lib/vault"

export type NewPassphrase = { next: string; confirmation: string }

export function NewPassphraseFields({
  value,
  error,
  autoFocus,
  onChange,
}: {
  value: NewPassphrase
  error: NewPassphraseError | null
  autoFocus?: boolean
  onChange: (value: NewPassphrase) => void
}) {
  const t = useTranslations("Lock")

  return (
    <>
      <PassphraseField
        label={t("newPassphrase")}
        autoComplete="new-password"
        autoFocus={autoFocus}
        value={value.next}
        error={error === "tooShort" ? t("tooShort", { min: PASSPHRASE_MIN_LENGTH }) : null}
        hint={t("hint")}
        onChange={(next) => onChange({ ...value, next })}
      />
      <PassphraseField
        label={t("confirmPassphrase")}
        autoComplete="new-password"
        value={value.confirmation}
        error={error === "mismatch" ? t("mismatch") : null}
        onChange={(confirmation) => onChange({ ...value, confirmation })}
      />
    </>
  )
}
