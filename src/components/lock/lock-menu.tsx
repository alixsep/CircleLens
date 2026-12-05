"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"

import { KeyRound, Lock, LockKeyhole, LockOpen, ShieldCheck } from "lucide-react"
import { toast } from "sonner"

import { PassphraseDialog } from "@/components/lock/passphrase-dialog"
import { RecoveryKeyDialog } from "@/components/lock/recovery-key-dialog"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { createRecoveryKey } from "@/lib/vault"
import { useGraphStore } from "@/store/use-graph-store"

import type { Passphrases } from "@/components/lock/passphrase-dialog"
import type { Secrets } from "@/lib/vault"

export type LockMode = "set" | "change" | "remove" | "recoveryKey"

type PendingRecoveryKey = { current: string; secrets: Partial<Secrets> & { recoveryKey: string } }

export function LockMenuItems({ onChoose }: { onChoose: (mode: LockMode) => void }) {
  const t = useTranslations("Lock")
  const hasPassphrase = useGraphStore((state) => state.vault !== null)

  if (!hasPassphrase) {
    return (
      <DropdownMenuItem onSelect={() => onChoose("set")}>
        <LockKeyhole className="size-3.5" /> {t("modes.set.menu")}
      </DropdownMenuItem>
    )
  }

  return (
    <>
      <DropdownMenuItem onSelect={() => void useGraphStore.getState().lock()}>
        <Lock className="size-3.5" /> {t("lockNow")}
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => onChoose("change")}>
        <KeyRound className="size-3.5" /> {t("modes.change.menu")}
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => onChoose("recoveryKey")}>
        <ShieldCheck className="size-3.5" /> {t("modes.recoveryKey.menu")}
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => onChoose("remove")}>
        <LockOpen className="size-3.5" /> {t("modes.remove.menu")}
      </DropdownMenuItem>
    </>
  )
}

export function LockDialog({ mode, onClose }: { mode: LockMode; onClose: () => void }) {
  const t = useTranslations("Lock")
  const [pending, setPending] = useState<PendingRecoveryKey | null>(null)

  const commit = async (current: string, secrets: Partial<Secrets> | null) => {
    const change = await useGraphStore.getState().changeLock(current, secrets)
    if (change === "wrongPassphrase") return false

    if (change === "saveFailed") toast.error(t("changeFailed"))
    else toast(t(`modes.${mode}.done`))
    onClose()
    return true
  }

  const submit = async ({ current, next }: Passphrases) => {
    if (mode === "change") return commit(current, { passphrase: next })
    if (mode === "remove") return commit(current, null)
    if (mode === "recoveryKey" && !(await useGraphStore.getState().checkPassphrase(current))) {
      return false
    }

    const recoveryKey = createRecoveryKey()
    setPending({
      current,
      secrets: mode === "set" ? { passphrase: next, recoveryKey } : { recoveryKey },
    })
    return true
  }

  if (pending) {
    return (
      <RecoveryKeyDialog
        recoveryKey={pending.secrets.recoveryKey}
        finishLabel={t(mode === "set" ? "modes.set.finish" : "modes.recoveryKey.finish")}
        onFinish={async () => void (await commit(pending.current, pending.secrets))}
        onClose={onClose}
      />
    )
  }

  return <PassphraseDialog mode={mode} onSubmit={submit} onClose={onClose} />
}
