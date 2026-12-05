"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"

import { NewPassphraseFields } from "@/components/lock/new-passphrase-fields"
import { PassphraseField } from "@/components/lock/passphrase-field"
import { Button } from "@/components/ui/button"
import { checkNewPassphrase } from "@/lib/vault"

import type { NewPassphrase } from "@/components/lock/new-passphrase-fields"
import type { NewPassphraseError } from "@/lib/vault"
import type { FormEvent } from "react"

export function RecoveryForm({
  onRecover,
}: {
  onRecover: (recoveryKey: string, passphrase: string) => Promise<boolean>
}) {
  const t = useTranslations("Lock")
  const [recoveryKey, setRecoveryKey] = useState("")
  const [fresh, setFresh] = useState<NewPassphrase>({ next: "", confirmation: "" })
  const [error, setError] = useState<NewPassphraseError | "wrongRecoveryKey" | null>(null)
  const [busy, setBusy] = useState(false)

  const recover = async (event: FormEvent) => {
    event.preventDefault()
    const invalid = checkNewPassphrase(fresh.next, fresh.confirmation)
    if (invalid) return setError(invalid)

    setBusy(true)
    if (await onRecover(recoveryKey, fresh.next)) return

    setBusy(false)
    setError("wrongRecoveryKey")
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={recover}>
      <PassphraseField
        label={t("recoveryKey")}
        autoComplete="off"
        autoFocus
        value={recoveryKey}
        error={error === "wrongRecoveryKey" ? t("wrongRecoveryKey") : null}
        onChange={(value) => {
          setRecoveryKey(value)
          setError(null)
        }}
      />
      <NewPassphraseFields
        value={fresh}
        error={error === "wrongRecoveryKey" ? null : error}
        onChange={(value) => {
          setFresh(value)
          setError(null)
        }}
      />
      <Button
        active
        fullWidth
        type="submit"
        className="mt-1 disabled:opacity-40"
        disabled={busy || !recoveryKey}
      >
        {t(busy ? "unlocking" : "unlock")}
      </Button>
    </form>
  )
}
