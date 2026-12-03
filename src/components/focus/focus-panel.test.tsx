import { NextIntlClientProvider } from "next-intl"

import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { FocusPanel } from "@/components/focus/focus-panel"
import messages from "@/i18n/messages/en.json"
import { toIsoDate } from "@/lib/date"
import { createInitialPlan } from "@/lib/graph/plan"
import { createGraphData, hydrateRuntimeNodes } from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { Focus } from "@/lib/graph/analysis"
import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"

const today = toIsoDate(new Date())

function person(id: string, label: string, data: Partial<GraphRuntimeNode> = {}) {
  return { id, label, W: 0, R: 0, S: 0, x: 0, y: 0, vx: 0, vy: 0, ...data }
}

function tie(id: string, source: string, target: string, type: GraphEdge["type"]): GraphEdge {
  return { id, source, target, type, leverage: { sourceToTarget: 0, targetToSource: 0 } }
}

function loadNetwork(focus?: Focus) {
  const graph = createGraphData(
    6,
    [person("n1", "Me"), person("n2", "Nina"), person("n3", "Kenji"), person("n4", "Amara")],
    [tie("e1", "n1", "n2", 4), tie("e2", "n2", "n3", 3), tie("e3", "n3", "n4", 4)],
    { ...createInitialPlan(), focus },
  )

  useGraphStore.setState({
    nodes: hydrateRuntimeNodes(graph),
    edges: graph.edges,
    plan: graph.plan,
  })
}

function renderPanel() {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <FocusPanel />
    </NextIntlClientProvider>,
  )
}

describe("FocusPanel", () => {
  beforeEach(() => loadNetwork({ personId: "n4", goal: "wealth" }))

  it("explains how to pick a target when nothing is in focus", () => {
    loadNetwork()
    renderPanel()

    expect(screen.getByText(/Pick one person you want to reach/)).toBeVisible()
  })

  it("shows the warmest route and spotlights it on the map", () => {
    renderPanel()

    expect(screen.getByRole("heading", { name: "Amara" })).toBeVisible()
    expect(screen.getByRole("list", { name: "Routes to Amara" })).toHaveTextContent(
      "NinaKenjiAmara",
    )
    expect(screen.getByText(/2 introductions away · Next: Check in with Nina/)).toBeVisible()
    expect(useWorkspaceStore.getState().analysisHighlight).toMatchObject({
      spotlight: true,
      nodeIds: ["n1", "n2", "n3", "n4"],
      edgeIds: ["e1", "e2", "e3"],
    })
  })

  it("logs talking to the first person on the route today", async () => {
    const user = userEvent.setup()
    renderPanel()

    await user.click(screen.getByRole("button", { name: "Talked to Nina today" }))

    expect(useGraphStore.getState().nodes[1].lastContact).toBe(today)
    expect(screen.getByText(/Next: Ask Nina to introduce you to Kenji/)).toBeVisible()
    expect(screen.getByRole("button", { name: "In touch today" })).toBeDisabled()
  })

  it("switches the goal and exits focus", async () => {
    const user = userEvent.setup()
    renderPanel()

    await user.click(screen.getByRole("radio", { name: "Status" }))
    expect(useGraphStore.getState().plan.focus).toEqual({ personId: "n4", goal: "status" })

    await user.click(screen.getByRole("button", { name: "Exit focus" }))
    expect(useGraphStore.getState().plan.focus).toBeUndefined()
  })

  it("says when nobody connects you to the target yet", () => {
    useGraphStore.setState((state) => ({ edges: state.edges.slice(0, 2) }))
    renderPanel()

    expect(screen.getByText(/Nobody you know connects you to Amara yet/)).toBeVisible()
    expect(useWorkspaceStore.getState().analysisHighlight).toMatchObject({
      nodeIds: ["n1", "n4"],
      edgeIds: [],
    })
  })
})
