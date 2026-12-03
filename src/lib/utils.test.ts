import { describe, expect, it } from "vitest"

import { isolateBidi } from "@/lib/utils"

describe("isolateBidi", () => {
  it("isolates only text written against the interface direction", () => {
    expect(isolateBidi({ person: "سینا", fit: 80 }, "ltr")).toEqual({
      person: "⁨سینا⁩",
      fit: 80,
    })
    expect(isolateBidi({ person: "Ana" }, "ltr")).toEqual({ person: "Ana" })
    expect(isolateBidi({ person: "Ana" }, "rtl")).toEqual({ person: "⁨Ana⁩" })
    expect(isolateBidi({ person: "سینا" }, "rtl")).toEqual({ person: "سینا" })
  })
})
