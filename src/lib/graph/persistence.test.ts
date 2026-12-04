import { beforeEach, describe, expect, it } from "vitest"

import { deferBackupReminder, isBackupDue } from "@/lib/graph/persistence"

describe("backup reminder", () => {
  beforeEach(() => localStorage.clear())

  it("waits for six people, then reminds once every thirty days", () => {
    expect(isBackupDue(localStorage, 5, "2026-06-01")).toBe(false)
    expect(isBackupDue(localStorage, 6, "2026-06-01")).toBe(true)

    deferBackupReminder(localStorage, "2026-06-01")

    expect(isBackupDue(localStorage, 6, "2026-06-30")).toBe(false)
    expect(isBackupDue(localStorage, 6, "2026-07-01")).toBe(true)
  })
})
