import { beforeEach, describe, expect, it } from "vitest"

import { BACKUP_REMINDER, deferBackupReminder, isBackupDue } from "@/lib/graph/persistence"

describe("backup reminder", () => {
  beforeEach(() => localStorage.clear())

  it("waits for a network worth losing, then reminds once a month", () => {
    expect(isBackupDue(localStorage, BACKUP_REMINDER.people - 1, "2026-06-01")).toBe(false)
    expect(isBackupDue(localStorage, BACKUP_REMINDER.people, "2026-06-01")).toBe(true)

    deferBackupReminder(localStorage, "2026-06-01")

    expect(isBackupDue(localStorage, BACKUP_REMINDER.people, "2026-06-30")).toBe(false)
    expect(isBackupDue(localStorage, BACKUP_REMINDER.people, "2026-07-01")).toBe(true)
  })
})
