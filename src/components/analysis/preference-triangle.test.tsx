import { useState } from "react"
import { NextIntlClientProvider } from "next-intl"

import { act, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { PreferenceTriangle, snapAnalysisWeights } from "@/components/analysis/preference-triangle"
import { TooltipProvider } from "@/components/ui/tooltip"
import messages from "@/i18n/messages/en.json"
import { DEFAULT_ANALYSIS_WEIGHTS } from "@/lib/graph/analysis"

afterEach(() => {
  vi.useRealTimers()
})

function Harness() {
  const [weights, setWeights] = useState(DEFAULT_ANALYSIS_WEIGHTS)

  return <PreferenceTriangle value={weights} onChange={setWeights} />
}

function renderHarness() {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <TooltipProvider>
        <Harness />
      </TooltipProvider>
    </NextIntlClientProvider>,
  )
}

describe("PreferenceTriangle", () => {
  it("snaps priorities to twelfth proportions without changing their total", () => {
    const snapped = snapAnalysisWeights({ wealth: 0.47, social: 0.48, status: 0.05 })

    expect(snapped).toEqual({ wealth: 0.5, social: 0.5, status: 0 })
    expect(snapped.wealth + snapped.social + snapped.status).toBe(1)
  })

  it("keeps common fractions such as one-third exactly representable", () => {
    expect(snapAnalysisWeights({ wealth: 1 / 3, social: 1 / 3, status: 1 / 3 })).toEqual({
      wealth: 1 / 3,
      social: 1 / 3,
      status: 1 / 3,
    })
    expect(snapAnalysisWeights({ wealth: 1 / 4, social: 1 / 2, status: 1 / 4 })).toEqual({
      wealth: 1 / 4,
      social: 1 / 2,
      status: 1 / 4,
    })
  })

  it("exposes its three normalized weights and supports keyboard adjustment", async () => {
    const user = userEvent.setup()
    renderHarness()

    const input = screen.getByRole("application", {
      name: "Goal balance: wealth 33 percent, social 33 percent, status 33 percent",
    })
    input.focus()
    await user.keyboard("{ArrowRight}{ArrowRight}")

    expect(input).toHaveAccessibleName(
      "Goal balance: wealth 17 percent, social 50 percent, status 33 percent",
    )
  })

  it("enables magnetic round-number snapping by default and lets the user turn it off", async () => {
    const user = userEvent.setup()
    renderHarness()

    const magnet = screen.getByRole("button", { name: "Snap to twelfth proportions" })
    expect(magnet).toHaveAttribute("aria-pressed", "true")
    await user.click(magnet)

    expect(magnet).toHaveAttribute("aria-pressed", "false")
    expect(screen.getByRole("application")).toHaveAccessibleName(
      "Goal balance: wealth 33 percent, social 33 percent, status 33 percent",
    )
  })

  it("debounces pointer changes while keeping the triangle preview responsive", () => {
    vi.useFakeTimers()
    const onChange = vi.fn()
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <TooltipProvider>
          <PreferenceTriangle value={DEFAULT_ANALYSIS_WEIGHTS} onChange={onChange} />
        </TooltipProvider>
      </NextIntlClientProvider>,
    )

    const triangle = screen.getByRole("application")
    vi.spyOn(triangle, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 240, 170))
    Object.defineProperty(triangle, "setPointerCapture", { value: vi.fn() })

    fireEvent.pointerDown(triangle, { clientX: 120, clientY: 4, pointerId: 1 })
    fireEvent.pointerMove(triangle, { clientX: 220, clientY: 166, pointerId: 1 })

    expect(onChange).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(79)
    })
    expect(onChange).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})
