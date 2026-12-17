"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"

import { NewPassphraseFields } from "@/components/lock/new-passphrase-fields"
import { PassphraseField } from "@/components/lock/passphrase-field"
import { AUTO_LOCK_MINUTES } from "@/components/lock/use-auto-lock"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { checkNewPassphrase } from "@/lib/vault"

import type { NewPassphrase } from "@/components/lock/new-passphrase-fields"
import type { NewPassphraseError } from "@/lib/vault"
import type { FormEvent } from "react"

export type PassphraseMode = "set" | "change" | "remove" | "recoveryKey" | "backup"
export type Passphrases = { current: string; next: string }

const ASKS_CURRENT = { set: false, change: true, remove: true, recoveryKey: true, backup: true }
const ASKS_NEXT = { set: true, change: true, remove: false, recoveryKey: false, backup: false }

export function PassphraseDialog({
  mode,
  onSubmit,
  onClose,
}: {
  mode: PassphraseMode
  onSubmit: (passphrases: Passphrases) => Promise<boolean>
  onClose: () => void
}) {
  const t = useTranslations("Lock")
  const actionsT = useTranslations("Actions")
  const [current, setCurrent] = useState("")
  const [fresh, setFresh] = useState<NewPassphrase>({ next: "", confirmation: "" })
  const [understood, setUnderstood] = useState(mode !== "set")
  const [error, setError] = useState<NewPassphraseError | "wrongPassphrase" | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const invalid = ASKS_NEXT[mode] && checkNewPassphrase(fresh.next, fresh.confirmation)
    if (invalid) return setError(invalid)

    setBusy(true)
    const accepted = await onSubmit({ current, next: fresh.next })
    setBusy(false)
    if (!accepted) setError("wrongPassphrase")
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent closeLabel={actionsT("close")}>
        <DialogTitle>{t(`modes.${mode}.title`)}</DialogTitle>
        <DialogDescription>
          {t(`modes.${mode}.description`, { minutes: AUTO_LOCK_MINUTES })}
        </DialogDescription>
        <form className="mt-4 flex flex-col gap-3" onSubmit={submit}>
          {ASKS_CURRENT[mode] && (
            <PassphraseField
              label={t(mode === "backup" ? "passphraseOrRecoveryKey" : "currentPassphrase")}
              autoComplete={mode === "backup" ? "off" : "current-password"}
              autoFocus
              value={current}
              error={error === "wrongPassphrase" ? t("wrongPassphrase") : null}
              onChange={(value) => {
                setCurrent(value)
                setError(null)
              }}
            />
          )}
          {ASKS_NEXT[mode] && (
            <NewPassphraseFields
              value={fresh}
              error={error === "wrongPassphrase" ? null : error}
              autoFocus={!ASKS_CURRENT[mode]}
              onChange={(value) => {
                setFresh(value)
                setError(null)
              }}
            />
          )}
          {mode === "set" && (
            <label className="text-text-muted text-app-sm mt-1 flex cursor-pointer items-start gap-3 leading-relaxed">
              <Checkbox
                className="mt-0.5"
                checked={understood}
                onCheckedChange={(state) => setUnderstood(state === true)}
              />
              {t("understand")}
            </label>
          )}
          <div className="mt-1 flex justify-end gap-1.5">
            <Button type="button" className="bg-transparent" disabled={busy} onClick={onClose}>
              {actionsT("cancel")}
            </Button>
            <Button
              active
              type="submit"
              className="disabled:cursor-default disabled:opacity-40"
              disabled={busy || !understood}
            >
              {t(`modes.${mode}.confirm`)}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
