import { NextIntlClientProvider } from "next-intl"

import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { ActPanel } from "@/components/act/act-panel"
import { TooltipProvider } from "@/components/ui/tooltip"
import messages from "@/i18n/messages/en.json"
import { toIsoDate } from "@/lib/date"
import { createInitialGraph, hydrateRuntimeNodes } from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

const today = toIsoDate(new Date())

function loadGraph(graph = createInitialGraph({ me: "Me", targetA: "Wealth", targetB: "Social" })) {
  useGraphStore.setState({
    nodes: hydrateRuntimeNodes(graph),
    edges: graph.edges,
    plan: graph.plan,
  })
  useGraphStore.getState().syncPlan(today)
}

function renderPanel() {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <TooltipProvider>
        <ActPanel />
      </TooltipProvider>
    </NextIntlClientProvider>,
  )
}

describe("ActPanel", () => {
  beforeEach(() => loadGraph())

  it("shows this week's moves with their reasons and highlights the next one", () => {
    renderPanel()

    expect(screen.getByText("This week")).toBeVisible()
    expect(screen.getByText("Day 1 of 7")).toBeVisible()
    expect(screen.getByRole("button", { name: /Check in with Wealth/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    expect(screen.getByText(/No contact logged/)).toBeVisible()
    expect(screen.getByRole("button", { name: /Give Social something first/ })).toBeVisible()
    expect(useWorkspaceStore.getState().analysisHighlight).toMatchObject({
      category: "keep",
      nodeIds: ["n1", "n2"],
    })
  })

  it("records how they responded and moves on to the next one", async () => {
    const user = userEvent.setup()
    renderPanel()

    const [firstMove] = screen.getAllByRole("listitem")
    await user.click(within(firstMove).getByRole("button", { name: "Warm response" }))

    expect(useGraphStore.getState().nodes[1].lastContact).toBe(today)
    expect(within(firstMove).getByText("Warm response")).toBeVisible()
    expect(screen.getByText("1/2")).toBeVisible()
    expect(useWorkspaceStore.getState().analysisHighlight).toMatchObject({
      category: "invest",
      nodeIds: ["n1", "n3"],
    })
  })

  it("resizes the week from the moves-per-week control", async () => {
    const user = userEvent.setup()
    renderPanel()

    await user.click(screen.getByRole("radio", { name: "1" }))

    expect(useGraphStore.getState().plan.movesPerWeek).toBe(1)
    expect(screen.getAllByRole("listitem")).toHaveLength(1)
  })

  it("keeps the chosen move open when resizing the week reorders it", async () => {
    const user = userEvent.setup()
    renderPanel()

    const [, secondMove] = screen.getAllByRole("listitem")
    await user.click(within(secondMove).getByRole("button", { name: "Warm response" }))
    await user.click(screen.getByRole("button", { name: /Check in with Wealth/ }))
    await user.click(screen.getByRole("radio", { name: "4" }))

    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent(/Give Social something first/)
    expect(screen.getByRole("button", { name: /Check in with Wealth/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
  })

  it("asks for people before it can plan anything", () => {
    const graph = createInitialGraph({ me: "Me", targetA: "A", targetB: "B" })
    loadGraph({ ...graph, edges: [] })
    renderPanel()

    expect(screen.getByText(/Add people and connect them to you/)).toBeVisible()
  })

  it("says you're caught up when everyone was contacted recently", () => {
    const graph = createInitialGraph({ me: "Me", targetA: "A", targetB: "B" })
    loadGraph({ ...graph, nodes: graph.nodes.map((node) => ({ ...node, lastContact: today })) })
    renderPanel()

    expect(screen.getByText(/caught up with everyone/)).toBeVisible()
  })
})
