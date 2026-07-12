import {
  GRAPH_BACKUP_STORAGE_KEY,
  GRAPH_RECOVERY_STORAGE_KEY,
  GRAPH_STORAGE_KEY,
  LEGACY_GRAPH_STORAGE_KEY,
  parseGraphData,
} from "@/lib/graph/structure"

import type { GraphData } from "@/lib/graph/structure"

export type PersistenceIssue =
  "invalidSavedGraph" | "recoveredBackup" | "storageUnavailable" | "saveFailed"

export type PersistedGraphLoad = {
  graph: GraphData | null
  issue: PersistenceIssue | null
}

function parseRawGraph(raw: string | null) {
  if (!raw) return null

  try {
    return parseGraphData(JSON.parse(raw))
  } catch {
    return null
  }
}

function preserveRawRecovery(storage: Storage, raw: string) {
  storage.setItem(GRAPH_RECOVERY_STORAGE_KEY, raw)
}

/** Loads current data without deleting malformed input, falling back to the last valid backup. */
export function loadPersistedGraph(storage: Storage): PersistedGraphLoad {
  try {
    const currentRaw = storage.getItem(GRAPH_STORAGE_KEY)
    const legacyRaw = currentRaw ? null : storage.getItem(LEGACY_GRAPH_STORAGE_KEY)
    const primaryRaw = currentRaw ?? legacyRaw

    if (primaryRaw) {
      const graph = parseRawGraph(primaryRaw)
      if (graph) {
        if (legacyRaw) {
          const migrated = persistGraphWithBackup(storage, graph)
          return { graph, issue: migrated ? null : "saveFailed" }
        }

        return { graph, issue: null }
      }

      try {
        preserveRawRecovery(storage, primaryRaw)
      } catch {
        return {
          graph: parseRawGraph(storage.getItem(GRAPH_BACKUP_STORAGE_KEY)),
          issue: "storageUnavailable",
        }
      }

      const backup = parseRawGraph(storage.getItem(GRAPH_BACKUP_STORAGE_KEY))
      return backup
        ? { graph: backup, issue: "recoveredBackup" }
        : { graph: null, issue: "invalidSavedGraph" }
    }

    const backup = parseRawGraph(storage.getItem(GRAPH_BACKUP_STORAGE_KEY))
    return backup ? { graph: backup, issue: "recoveredBackup" } : { graph: null, issue: null }
  } catch {
    return { graph: null, issue: "storageUnavailable" }
  }
}

/** Writes a validated graph while retaining the previous valid save or malformed raw data. */
export function persistGraphWithBackup(storage: Storage, graph: GraphData) {
  try {
    const currentRaw = storage.getItem(GRAPH_STORAGE_KEY)

    if (currentRaw) {
      if (parseRawGraph(currentRaw)) {
        storage.setItem(GRAPH_BACKUP_STORAGE_KEY, currentRaw)
      } else {
        preserveRawRecovery(storage, currentRaw)
      }
    }

    storage.setItem(GRAPH_STORAGE_KEY, JSON.stringify(graph))
    return true
  } catch {
    return false
  }
}
