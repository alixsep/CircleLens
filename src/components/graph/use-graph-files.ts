"use client"

import { useEffect, useRef, useState } from "react"
import { useLocale, useTranslations } from "next-intl"

import { toast } from "sonner"

import { useToday } from "@/components/graph/use-today"
import { LEGACY_ENCODINGS } from "@/i18n/locales"
import { decodeContactFile, parseContacts, toVCards } from "@/lib/contacts"
import { download } from "@/lib/download"
import { deferBackupReminder, encodeText, isBackupDue } from "@/lib/graph/persistence"
import { createGraphData, ME_NODE_ID } from "@/lib/graph/structure"
import { isSealedBy, openVault, readSealed } from "@/lib/vault"
import { useGraphStore } from "@/store/use-graph-store"

import type { AppLocale } from "@/i18n/locales"
import type { ContactCard } from "@/lib/contacts"
import type { Vault } from "@/lib/vault"
import type { CountryCode } from "libphonenumber-js"
import type { ChangeEvent } from "react"

const GRAPH_FILE_NAME = "network_graph.json"
const CONTACTS_FILE_NAME = "circlelens_contacts.vcf"
const MAX_GRAPH_BYTES = 5 * 1024 * 1024
const MAX_CONTACT_BYTES = 50 * 1024 * 1024
const BACKUP_TOAST_MS = 12000

function takeFile(event: ChangeEvent<HTMLInputElement>) {
  const file = event.target.files?.[0]
  event.target.value = ""
  return file
}

export function useGraphFiles() {
  const errorsT = useTranslations("Errors")
  const notificationsT = useTranslations("Notifications")
  const fileInputRef = useRef<HTMLInputElement>(null)
  const contactInputRef = useRef<HTMLInputElement>(null)
  const locale = useLocale() as AppLocale
  const [contactImport, setContactImport] = useState<{
    cards: ContactCard[]
    skipped: number
  } | null>(null)
  const [lockedBackup, setLockedBackup] = useState<string | null>(null)
  const today = useToday()

  const readFile = async (file: File, maxBytes: number) => {
    if (file.size > maxBytes) {
      toast.error(errorsT("fileTooLarge"))
      return null
    }

    try {
      return new Uint8Array(await file.arrayBuffer())
    } catch {
      toast.error(errorsT("fileReadFailed"))
      return null
    }
  }

  const exportGraph = async () => {
    const { nodeIdCounter, nodes, edges, plan, vault } = useGraphStore.getState()
    const data = createGraphData(nodeIdCounter, nodes, edges, plan)
    const file = await encodeText(JSON.stringify(data, null, 2), vault)
    download(file, GRAPH_FILE_NAME, "application/json")
    deferBackupReminder(localStorage, today)
    toast(notificationsT("exported"))
  }

  const finishImport = async (text: string, vault?: Vault) => {
    if (await useGraphStore.getState().importGraph(text, vault)) toast(notificationsT("imported"))
    else toast.error(errorsT("invalidGraphFileFormat"))
  }

  const importGraph = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = takeFile(event)
    const bytes = file ? await readFile(file, MAX_GRAPH_BYTES) : null
    if (bytes === null) return

    const text = new TextDecoder().decode(bytes)
    const sealed = readSealed(text)
    if (sealed && !isSealedBy(sealed, useGraphStore.getState().vault)) setLockedBackup(text)
    else await finishImport(text)
  }

  const openLockedBackup = async (secret: string) => {
    const sealed = readSealed(lockedBackup)
    const vault =
      sealed &&
      ((await openVault(sealed, "passphrase", secret)) ??
        (await openVault(sealed, "recoveryKey", secret)))
    if (!lockedBackup || !vault) return false

    setLockedBackup(null)
    await finishImport(lockedBackup, vault)
    return true
  }

  const exportContacts = async () => {
    const people = useGraphStore.getState().nodes.filter((node) => node.id !== ME_NODE_ID)
    download(await toVCards(people), CONTACTS_FILE_NAME, "text/vcard")
    toast(notificationsT("contactsExported"))
  }

  const importContacts = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = takeFile(event)
    const bytes = file ? await readFile(file, MAX_CONTACT_BYTES) : null
    if (bytes === null) return

    const region = new Intl.Locale(navigator.language).maximize().region as CountryCode | undefined
    const text = decodeContactFile(bytes, LEGACY_ENCODINGS[locale])
    const parsed = await parseContacts(text, region)
    if (parsed.cards.length) setContactImport(parsed)
    else toast.error(errorsT("noContactsFound"))
  }

  return {
    fileInputRef,
    contactInputRef,
    contactImport,
    closeContactImport: () => setContactImport(null),
    lockedBackup,
    openLockedBackup,
    closeLockedBackup: () => setLockedBackup(null),
    exportGraph,
    importGraph,
    exportContacts,
    importContacts,
  }
}

export function useBackupReminder() {
  const actionsT = useTranslations("Actions")
  const notificationsT = useTranslations("Notifications")
  const { exportGraph } = useGraphFiles()
  const today = useToday()
  const nodeCount = useGraphStore((state) => state.nodes.length)
  const checkedRef = useRef(false)

  useEffect(() => {
    if (checkedRef.current || nodeCount === 0) return

    checkedRef.current = true
    if (
      !useGraphStore.getState().graphPersisted ||
      !isBackupDue(localStorage, nodeCount - 1, today)
    ) {
      return
    }

    deferBackupReminder(localStorage, today)
    void navigator.storage?.persist?.()
    toast(notificationsT("backupDue"), {
      duration: BACKUP_TOAST_MS,
      action: { label: actionsT("export"), onClick: exportGraph },
    })
  }, [actionsT, exportGraph, nodeCount, notificationsT, today])
}
