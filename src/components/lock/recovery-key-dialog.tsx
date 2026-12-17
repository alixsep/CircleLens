"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"

import { Copy, Download } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { download } from "@/lib/download"

const RECOVERY_FILE_NAME = "circlelens-recovery-key.txt"

export function RecoveryKeyDialog({
  recoveryKey,
  finishLabel,
  onFinish,
  onClose,
}: {
  recoveryKey: string
  finishLabel: string
  onFinish: () => Promise<void>
  onClose: () => void
}) {
  const t = useTranslations("Lock")
  const actionsT = useTranslations("Actions")
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  const copy = async () => {
    await navigator.clipboard.writeText(recoveryKey)
    toast(t("recovery.copied"))
  }

  const finish = async () => {
    setBusy(true)
    await onFinish()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent closeLabel={actionsT("close")}>
        <DialogTitle>{t("recovery.title")}</DialogTitle>
        <DialogDescription>{t("recovery.description")}</DialogDescription>
        <p
          className="bg-shade-2 text-app-lg mt-4 rounded-xl px-4 py-3.5 text-center font-mono tracking-wider break-all select-all"
          dir="ltr"
        >
          {recoveryKey}
        </p>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <Button icon={<Copy size={12} />} onClick={copy}>
            {t("recovery.copy")}
          </Button>
          <Button
            icon={<Download size={12} />}
            onClick={() =>
              download(t("recovery.file", { recoveryKey }), RECOVERY_FILE_NAME, "text/plain")
            }
          >
            {t("recovery.download")}
          </Button>
        </div>
        <label className="text-text-muted text-app-sm mt-4 flex cursor-pointer items-start gap-3 leading-relaxed">
          <Checkbox
            className="mt-0.5"
            checked={saved}
            onCheckedChange={(state) => setSaved(state === true)}
          />
          {t("recovery.saved")}
        </label>
        <div className="mt-4 flex justify-end gap-1.5">
          <Button className="bg-transparent" disabled={busy} onClick={onClose}>
            {actionsT("cancel")}
          </Button>
          <Button
            active
            className="disabled:cursor-default disabled:opacity-40"
            disabled={busy || !saved}
            onClick={finish}
          >
            {finishLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
