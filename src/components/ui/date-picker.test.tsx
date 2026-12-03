import { NextIntlClientProvider } from "next-intl"

import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { DatePicker } from "@/components/ui/date-picker"

import type { AppLocale } from "@/i18n/locales"

function renderPicker(locale: AppLocale, value?: string) {
  const onChange = vi.fn()

  render(
    <NextIntlClientProvider locale={locale} messages={{}}>
      <DatePicker
        label="Last contact"
        placeholder="No contact logged"
        value={value}
        max="2026-12-02"
        onChange={onChange}
      />
    </NextIntlClientProvider>,
  )

  return onChange
}

describe("DatePicker", () => {
  it("names the field together with its current value", () => {
    renderPicker("en", "2026-11-24")

    expect(screen.getByRole("button", { name: "Last contact Nov 24, 2026" })).toBeInTheDocument()
  })

  it("picks a day as an ISO date and closes", async () => {
    const user = userEvent.setup()
    const onChange = renderPicker("en")

    await user.click(screen.getByRole("button", { name: "Last contact No contact logged" }))
    await user.click(screen.getByRole("button", { name: /December 1st, 2026/ }))

    expect(onChange).toHaveBeenCalledWith("2026-12-01")
    expect(screen.queryByRole("grid")).not.toBeInTheDocument()
  })

  it("clears the date when the selected day is picked again", async () => {
    const user = userEvent.setup()
    const onChange = renderPicker("en", "2026-11-24")

    await user.click(screen.getByRole("button", { name: /Last contact/ }))
    await user.click(screen.getByRole("button", { name: /November 24th, 2026/ }))

    expect(onChange).toHaveBeenCalledWith(undefined)
  })

  it("does not offer days after the latest allowed date", async () => {
    const user = userEvent.setup()
    renderPicker("en")

    await user.click(screen.getByRole("button", { name: /Last contact/ }))

    expect(screen.getByRole("button", { name: /December 3rd, 2026/ })).toBeDisabled()
    expect(screen.getByRole("button", { name: /next month/i })).toHaveAttribute(
      "aria-disabled",
      "true",
    )
  })

  it("shows the Persian calendar in Persian", async () => {
    const user = userEvent.setup()
    renderPicker("fa", "2026-11-24")

    await user.click(screen.getByRole("button", { name: /Last contact/ }))

    expect(screen.getByRole("grid", { name: "آذر ۱۴۰۵" })).toBeInTheDocument()
  })
})
