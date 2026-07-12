import { NextIntlClientProvider } from "next-intl"

import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { BottomInspector } from "@/components/inspector/bottom-inspector"
import { TooltipProvider } from "@/components/ui/tooltip"
import messages from "@/i18n/messages/en.json"
import { createInitialGraph, hydrateRuntimeNodes } from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

describe("BottomInspector", () => {
  beforeEach(() => {
    const graph = createInitialGraph({ me: "Me", targetA: "Ava", targetB: "Bea" })
    useGraphStore.setState({
      nodes: hydrateRuntimeNodes(graph),
      edges: graph.edges,
      selectedNodeId: "n2",
      selectedEdgeId: null,
      edgeReturnNodeId: null,
    })
    useWorkspaceStore.setState({
      inspectorOpen: true,
      inspectorView: "analysis",
      analysisHighlight: null,
    })
  })

  it("returns from analysis by deselecting and opening the quick guide", async () => {
    const user = userEvent.setup()

    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <TooltipProvider>
          <BottomInspector />
        </TooltipProvider>
      </NextIntlClientProvider>,
    )

    await user.click(screen.getByRole("button", { name: "Back to Quick Guide" }))

    expect(useGraphStore.getState()).toMatchObject({
      selectedNodeId: null,
      selectedEdgeId: null,
    })
    expect(useWorkspaceStore.getState()).toMatchObject({
      inspectorOpen: true,
      inspectorView: "selection",
    })
    expect(screen.getByRole("heading", { name: "Quick Guide" })).toBeVisible()
  })
})
