"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"

import { Trash2 } from "lucide-react"

import { PassphraseField } from "@/components/lock/passphrase-field"
import { RecoveryForm } from "@/components/lock/recovery-form"
import { CircleLensIcon } from "@/components/top-bar/circlelens-icon"
import { Button } from "@/components/ui/button"
import { ConfirmableButton } from "@/components/ui/confirmable-button"

import type { FormEvent } from "react"

const linkClassName =
  "text-text-muted hover:text-text-main text-app-sm mx-auto mt-6 cursor-pointer transition-colors"

export function LockScreen({
  onUnlock,
  onRecover,
  onErase,
}: {
  onUnlock: (passphrase: string) => Promise<boolean>
  onRecover: (recoveryKey: string, passphrase: string) => Promise<boolean>
  onErase: () => void
}) {
  const t = useTranslations("Lock")
  const actionsT = useTranslations("Actions")
  const [passphrase, setPassphrase] = useState("")
  const [wrong, setWrong] = useState(false)
  const [busy, setBusy] = useState(false)
  const [recovering, setRecovering] = useState(false)

  const unlock = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    if (await onUnlock(passphrase)) return

    setBusy(false)
    setWrong(true)
  }

  return (
    <main className="bg-shade-0 text-text-main text-app-md grid min-h-dvh place-items-center px-6 py-10">
      <div className="flex w-full max-w-xs flex-col">
        <CircleLensIcon showBackground={false} className="mx-auto size-12" aria-hidden="true" />
        <h1 className="text-app-lg mt-5 text-center font-semibold">{t("title")}</h1>
        <p className="text-text-muted text-app-sm mt-1 mb-6 text-center leading-relaxed">
          {t(recovering ? "recoverDescription" : "description")}
        </p>

        {recovering ? (
          <>
            <RecoveryForm onRecover={onRecover} />
            <button type="button" className={linkClassName} onClick={() => setRecovering(false)}>
              {t("usePassphrase")}
            </button>
            <p className="text-text-muted text-app-sm mt-8 leading-relaxed">{t("lostBoth")}</p>
            <ConfirmableButton
              fullWidth
              className="mt-3"
              confirmLabel={actionsT("confirmDelete")}
              icon={<Trash2 size={12} />}
              onConfirm={onErase}
            >
              {t("erase")}
            </ConfirmableButton>
          </>
        ) : (
          <>
            <form className="flex flex-col gap-3" onSubmit={unlock}>
              <PassphraseField
                label={t("passphrase")}
                autoComplete="current-password"
                autoFocus
                value={passphrase}
                error={wrong ? t("wrongPassphrase") : null}
                onChange={(value) => {
                  setPassphrase(value)
                  setWrong(false)
                }}
              />
              <Button
                active
                fullWidth
                type="submit"
                className="disabled:opacity-40"
                disabled={busy || !passphrase}
              >
                {t(busy ? "unlocking" : "unlock")}
              </Button>
            </form>
            <button type="button" className={linkClassName} onClick={() => setRecovering(true)}>
              {t("forgot")}
            </button>
          </>
        )}
      </div>
    </main>
  )
}
