import { describe, expect, it } from "vitest"

import { addDays, fromIsoDate, getDaysBetween, getMsUntilTomorrow, toIsoDate } from "@/lib/date"

describe("calendar dates", () => {
  it("formats the local calendar day with zero padding", () => {
    expect(toIsoDate(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05")
  })

  it("reads an ISO day back as local midnight of that day", () => {
    expect(fromIsoDate("2026-01-05")).toEqual(new Date(2026, 0, 5))
    expect(toIsoDate(fromIsoDate("2026-12-31"))).toBe("2026-12-31")
  })

  it("measures the time left until local midnight", () => {
    expect(getMsUntilTomorrow(new Date(2026, 0, 5, 23, 59))).toBe(60_000)
    expect(getMsUntilTomorrow(new Date(2026, 11, 31, 12))).toBe(12 * 3_600_000)
  })

  it("counts whole days and never reports a future date as negative", () => {
    expect(getDaysBetween("2026-02-27", "2026-03-02")).toBe(3)
    expect(getDaysBetween("2026-03-02", "2026-03-02")).toBe(0)
    expect(getDaysBetween("2026-03-09", "2026-03-02")).toBe(0)
  })

  it("adds days across month and year boundaries", () => {
    expect(addDays("2026-02-27", 7)).toBe("2026-03-06")
    expect(addDays("2026-12-29", 7)).toBe("2027-01-05")
  })
})
