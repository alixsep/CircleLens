import { getDaysBetween } from "@/lib/date"
import { parseGraphData } from "@/lib/graph/structure"
import { readItem, writeItem } from "@/lib/storage"

import type { GraphData } from "@/lib/graph/structure"

export const GRAPH_STORAGE_KEY = "network_graph_state_v2"
const BACKUP_STORAGE_KEY = "network_graph_backup_v2"
export const GRAPH_RECOVERY_STORAGE_KEY = "network_graph_recovery_v2"
const LEGACY_STORAGE_KEY = "network_graph_state_v1"

const BACKUP_REMINDER = { storageKey: "circlelens_backup_reminded", days: 30, people: 6 }

export type PersistenceIssue =
  "invalidSavedGraph" | "recoveredBackup" | "storageUnavailable" | "saveFailed"

type PersistedGraphLoad = { graph: GraphData | null; issue: PersistenceIssue | null }

function parseRawGraph(raw: string | null) {
  try {
    return raw ? parseGraphData(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

/** Never deletes unreadable data: it is moved aside for recovery and the last valid save is used. */
export function loadPersistedGraph(storage: Storage): PersistedGraphLoad {
  try {
    const current = storage.getItem(GRAPH_STORAGE_KEY)
    const legacy = current ? null : storage.getItem(LEGACY_STORAGE_KEY)
    const raw = current ?? legacy
    const graph = parseRawGraph(raw)
    if (graph) {
      return {
        graph,
        issue: legacy && !persistGraphWithBackup(storage, graph) ? "saveFailed" : null,
      }
    }

    const backup = parseRawGraph(storage.getItem(BACKUP_STORAGE_KEY))
    if (raw && !writeItem(storage, GRAPH_RECOVERY_STORAGE_KEY, raw)) {
      return { graph: backup, issue: "storageUnavailable" }
    }
    if (backup) return { graph: backup, issue: "recoveredBackup" }

    return { graph: null, issue: raw ? "invalidSavedGraph" : null }
  } catch {
    return { graph: null, issue: "storageUnavailable" }
  }
}

export function persistGraphWithBackup(storage: Storage, graph: GraphData) {
  try {
    const current = storage.getItem(GRAPH_STORAGE_KEY)
    if (current) {
      storage.setItem(
        parseRawGraph(current) ? BACKUP_STORAGE_KEY : GRAPH_RECOVERY_STORAGE_KEY,
        current,
      )
    }

    storage.setItem(GRAPH_STORAGE_KEY, JSON.stringify(graph))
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
