import { getDaysBetween } from "@/lib/date"
import { parseGraphData } from "@/lib/graph/structure"
import { readItem, writeItem } from "@/lib/storage"
import { readSealed, seal, unseal } from "@/lib/vault"

import type { GraphData } from "@/lib/graph/structure"
import type { Vault } from "@/lib/vault"

export const GRAPH_STORAGE_KEY = "network_graph_state_v2"
const BACKUP_STORAGE_KEY = "network_graph_backup_v2"
export const GRAPH_RECOVERY_STORAGE_KEY = "network_graph_recovery_v2"
const LEGACY_STORAGE_KEY = "network_graph_state_v1"
const SAVED_KEYS = [
  GRAPH_STORAGE_KEY,
  BACKUP_STORAGE_KEY,
  GRAPH_RECOVERY_STORAGE_KEY,
  LEGACY_STORAGE_KEY,
]

const BACKUP_REMINDER = { storageKey: "circlelens_backup_reminded", days: 30, people: 6 }

export type PersistenceIssue =
  "invalidSavedGraph" | "recoveredBackup" | "storageUnavailable" | "saveFailed"

type PersistedGraphLoad = { graph: GraphData | null; issue: PersistenceIssue | null }

async function decodeText(text: string | null, vault: Vault | null) {
  const sealed = readSealed(text)
  if (!sealed) return text

  return vault ? unseal(vault, sealed) : null
}

export async function encodeText(text: string, vault: Vault | null) {
  return vault ? seal(vault, text) : text
}

export async function readGraphText(text: string | null, vault: Vault | null) {
  try {
    const json = await decodeText(text, vault)
    return json ? parseGraphData(JSON.parse(json)) : null
  } catch {
    return null
  }
}

export function findSealedGraph(storage: Storage) {
  return (
    readSealed(readItem(storage, GRAPH_STORAGE_KEY)) ??
    readSealed(readItem(storage, BACKUP_STORAGE_KEY))
  )
}

/** Never deletes unreadable data: it is moved aside for recovery and the last valid save is used. */
export async function loadPersistedGraph(
  storage: Storage,
  vault: Vault | null,
): Promise<PersistedGraphLoad> {
  try {
    const current = storage.getItem(GRAPH_STORAGE_KEY)
    const legacy = current ? null : storage.getItem(LEGACY_STORAGE_KEY)
    const raw = current ?? legacy
    const graph = await readGraphText(raw, vault)
    if (graph) {
      const migrated = !legacy || (await persistGraphWithBackup(storage, graph, vault))
      return { graph, issue: migrated ? null : "saveFailed" }
    }

    const backup = await readGraphText(storage.getItem(BACKUP_STORAGE_KEY), vault)
    if (raw && !writeItem(storage, GRAPH_RECOVERY_STORAGE_KEY, raw)) {
      return { graph: backup, issue: "storageUnavailable" }
    }
    if (backup) return { graph: backup, issue: "recoveredBackup" }

    return { graph: null, issue: raw ? "invalidSavedGraph" : null }
  } catch {
    return { graph: null, issue: "storageUnavailable" }
  }
}

export async function persistGraphWithBackup(
  storage: Storage,
  graph: GraphData,
  vault: Vault | null,
) {
  try {
    const current = storage.getItem(GRAPH_STORAGE_KEY)
    const currentIsValid = (await readGraphText(current, vault)) !== null
    const next = await encodeText(JSON.stringify(graph), vault)

    if (current) {
      storage.setItem(currentIsValid ? BACKUP_STORAGE_KEY : GRAPH_RECOVERY_STORAGE_KEY, current)
    }
    storage.setItem(GRAPH_STORAGE_KEY, next)
    return true
  } catch {
    return false
  }
}

/** Re-encodes every saved copy at once, so no copy is left readable under the old passphrase. */
export async function recodeSavedGraph(storage: Storage, from: Vault | null, to: Vault | null) {
  const saved = SAVED_KEYS.flatMap((key) => {
    const raw = readItem(storage, key)
    return raw === null ? [] : [{ key, raw }]
  })
  const recoded = await Promise.all(
    saved.map(async ({ key, raw }) => {
      const text = await decodeText(raw, from)
      return { key, value: text === null ? raw : await encodeText(text, to) }
    }),
  )

  try {
    recoded.forEach(({ key, value }) => storage.setItem(key, value))
    return true
  } catch {
    saved.forEach(({ key, raw }) => writeItem(storage, key, raw))
    return false
  }
}

export function eraseSavedGraph(storage: Storage) {
  try {
    SAVED_KEYS.forEach((key) => storage.removeItem(key))
    return true
  } catch {
    return false
  }
}

export function isBackupDue(storage: Storage, peopleCount: number, today: string) {
  if (peopleCount < BACKUP_REMINDER.people) return false

  const reminded = readItem(storage, BACKUP_REMINDER.storageKey)
  return !reminded || getDaysBetween(reminded, today) >= BACKUP_REMINDER.days
}

export function deferBackupReminder(storage: Storage, today: string) {
  writeItem(storage, BACKUP_REMINDER.storageKey, today)
}
