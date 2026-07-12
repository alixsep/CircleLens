import { NextIntlClientProvider } from "next-intl"

import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { AnalysisPanel } from "@/components/analysis/analysis-panel"
import { TooltipProvider } from "@/components/ui/tooltip"
import messages from "@/i18n/messages/en.json"
import { createInitialGraph, hydrateRuntimeNodes } from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

function renderPanel() {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <TooltipProvider>
        <AnalysisPanel />
      </TooltipProvider>
    </NextIntlClientProvider>,
  )
}

describe("AnalysisPanel", () => {
  beforeEach(() => {
    const graph = createInitialGraph({ me: "Me", targetA: "Wealth", targetB: "Social" })
    useGraphStore.setState({ nodes: hydrateRuntimeNodes(graph), edges: graph.edges })
    useWorkspaceStore.setState({
      analysisWeights: { wealth: 1, social: 0, status: 0 },
    })
  })

  it("shows six vertical lenses with a ten-dot priority meter", () => {
    renderPanel()

    expect(screen.getAllByRole("button")).toHaveLength(7)
    expect(screen.getAllByRole("img")).toHaveLength(6)
    expect(screen.getByRole("button", { name: /Goal fit/i })).toBeVisible()
    expect(screen.getByText("Suggested move")).toBeVisible()
    expect(screen.getByRole("application").parentElement).not.toHaveClass("inspector:border-e")
    expect(screen.getByRole("button", { name: "Snap to twelfth proportions" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
  })

  it("shows a practical readout for the selected lens", async () => {
    const user = userEvent.setup()
    renderPanel()

    await user.click(screen.getByRole("button", { name: /Dormant tie/i }))

    expect(screen.getByText(/Reopen contact with/)).toBeVisible()
    expect(screen.getByText(/let their response update your view/)).toBeVisible()
  })
})
