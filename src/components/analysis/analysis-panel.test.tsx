import { NextIntlClientProvider } from "next-intl"

import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { AnalysisPanel } from "@/components/analysis/analysis-panel"
import { TooltipProvider } from "@/components/ui/tooltip"
import messages from "@/i18n/messages/en.json"
import { LENS_STYLES } from "@/lib/graph/analysis"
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
    useGraphStore.setState({
      nodes: hydrateRuntimeNodes(graph),
      edges: graph.edges,
      plan: { ...graph.plan, weights: { wealth: 1, social: 0, status: 0 } },
    })
  })

  it("lists all six lenses and opens on the first one with findings", () => {
    renderPanel()

    for (const title of [
      "Goal fit",
      "Warm path",
      "Bridge resilience",
      "Reciprocity gap",
      "Dormant tie",
      "Network coverage",
    ]) {
      expect(screen.getByRole("button", { name: new RegExp(title) })).toBeVisible()
    }
    expect(screen.getByRole("button", { name: /Goal fit/ })).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByText(/Wealth fits what you want right now at 100%/)).toBeVisible()
    expect(useWorkspaceStore.getState().analysisHighlight).toMatchObject({
      ...LENS_STYLES.goalFit,
      nodeIds: ["n1", "n2"],
    })
  })

  it("steps through a lens's findings and highlights each one", async () => {
    const user = userEvent.setup()
    renderPanel()

    expect(screen.getByRole("button", { name: "1 of 2" })).toHaveAttribute("aria-current", "true")
    await user.click(screen.getByRole("button", { name: "Next finding" }))

    expect(screen.getByText(/Social fits what you want right now at 20%/)).toBeVisible()
    expect(useWorkspaceStore.getState().analysisHighlight).toMatchObject({ nodeIds: ["n1", "n3"] })
  })

  it("explains a clear lens instead of inventing a finding", async () => {
    const user = userEvent.setup()
    renderPanel()

    await user.click(screen.getByRole("button", { name: /Warm path/ }))

    expect(screen.getByText(/No indirect opportunity is visible yet/)).toBeVisible()
    expect(useWorkspaceStore.getState().analysisHighlight).toBeNull()
  })
})
