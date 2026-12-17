import { describe, expect, it } from "vitest"

import { formatShortcut } from "@/lib/keyboard"

describe("keyboard", () => {
  it("writes shortcuts the way each platform does", () => {
    expect(formatShortcut("redo", true)).toBe("⇧⌘Z")
    expect(formatShortcut("redo", false)).toBe("Ctrl+Shift+Z")
    expect(formatShortcut("shortcuts", true)).toBe("⌘/")
    expect(formatShortcut("newPerson", false)).toBe("N")
  })
})
