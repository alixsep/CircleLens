import { NextIntlClientProvider } from "next-intl"

import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { QuickGuide } from "@/components/inspector/quick-guide"
import messages from "@/i18n/messages/en.json"

describe("QuickGuide", () => {
  it("explains the graph model and the analysis workflow", () => {
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <QuickGuide />
      </NextIntlClientProvider>,
    )

    expect(screen.getByRole("heading", { name: "Quick Guide" })).toBeVisible()
    expect(screen.getByTestId("quick-guide-visual")).toBeVisible()
    expect(screen.getByTestId("quick-guide-visual").closest("div.h-full")).toHaveClass(
      "overflow-y-auto",
    )
    expect(screen.getByRole("list", { name: "CircleLens workflow" })).toBeVisible()
    expect(screen.getByText("Wealth")).toBeVisible()
    expect(screen.getByText("Social / romantic")).toBeVisible()
    expect(screen.getByText("Status")).toBeVisible()
    expect(screen.getByText("−2 dislike")).toBeVisible()
    expect(screen.getByText(/Find the next useful move/)).toBeVisible()
    expect(screen.getByText(/self-estimates and conversation prompts/)).toBeVisible()
  })
})
