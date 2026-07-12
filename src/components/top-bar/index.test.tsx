import { NextIntlClientProvider } from "next-intl"

import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { TopBar } from "@/components/top-bar"
import { TooltipProvider } from "@/components/ui/tooltip"
import messages from "@/i18n/messages/en.json"

describe("TopBar", () => {
  it("makes toolbar controls discoverable and exposes the repository link", () => {
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <TooltipProvider>
          <TopBar />
        </TooltipProvider>
      </NextIntlClientProvider>,
    )

    for (const label of ["Menu", "Add person", "Analyze", "Language"]) {
      expect(screen.getByRole("button", { name: label })).toHaveClass("cursor-pointer")
    }

    expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/alixsep/CircleLens",
    )
  })

  it("keeps the chrome flat while making menu options feel interactive", async () => {
    const user = userEvent.setup()

    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <TooltipProvider>
          <TopBar />
        </TooltipProvider>
      </NextIntlClientProvider>,
    )

    expect(screen.getByRole("banner")).toHaveClass("bg-shade-1")
    expect(screen.getByRole("button", { name: "Menu" }).className).not.toMatch(/hover:bg-/)

    await user.click(screen.getByRole("button", { name: "Menu" }))

    expect(screen.getByRole("menuitem", { name: "Save current layout" })).toHaveClass(
      "cursor-pointer",
    )
  })
})
