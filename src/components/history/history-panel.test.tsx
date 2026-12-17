import { NextIntlClientProvider } from "next-intl"

import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { HistoryPanel } from "@/components/history/history-panel"
import { TooltipProvider } from "@/components/ui/tooltip"
import messages from "@/i18n/messages/en.json"
import { toIsoDate } from "@/lib/date"
import { createInitialPlan } from "@/lib/graph/plan"
import { createGraphData, hydrateRuntimeNodes } from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"

const today = toIsoDate(new Date())

function person(id: string, label: string) {
  return { id, label, W: 0, R: 0, S: 0, x: 0, y: 0, vx: 0, vy: 0 }
}

function loadNetwork(selectedNodeId: string | null) {
  const graph = createGraphData({
    nodeIdCounter: 4,
    nodes: [person("n1", "Me"), person("n2", "Nina"), person("n3", "Kenji")],
    edges: [],
    plan: {
      ...createInitialPlan(),
      replies: {
        n2: [{ date: "2026-01-10", outcome: "warm", note: "Coffee downtown" }],
        n3: [{ date: "2026-02-03", outcome: "cold", kind: "ask" }],
      },
    },
  })

  useGraphStore.setState({
    nodes: hydrateRuntimeNodes(graph),
    edges: graph.edges,
    plan: graph.plan,
    selectedNodeId,
    selectedEdgeId: null,
  })
}

function renderPanel() {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <TooltipProvider>
        <HistoryPanel />
      </TooltipProvider>
    </NextIntlClientProvider>,
  )
}

const rows = () => within(screen.getByRole("list")).getAllByRole("listitem")

describe("HistoryPanel", () => {
  beforeEach(() => loadNetwork(null))

  it("lists everyone's contacts newest first and opens a person from their name", async () => {
    const user = userEvent.setup()
    renderPanel()

    expect(screen.getByText(/Select someone on the map/)).toBeVisible()
    expect(rows().map((row) => row.textContent)).toEqual([
      expect.stringMatching(/^Kenji.*Asked/),
      expect.stringMatching(/^Nina.*Coffee downtown/),
    ])

    await user.click(screen.getByRole("button", { name: "Nina" }))

    expect(screen.getByRole("heading", { name: "Nina" })).toBeVisible()
    expect(rows()).toHaveLength(1)
  })

  it("logs a contact for the selected person and moves their last contact forward", async () => {
    const user = userEvent.setup()
    loadNetwork("n3")
    renderPanel()

    await user.type(screen.getByRole("textbox", { name: "Log a contact" }), "Lunch with the team")
    await user.click(screen.getByRole("button", { name: "Log: Warm response" }))

    expect(screen.getByRole("textbox", { name: "Log a contact" })).toHaveValue("")
    expect(rows()[0]).toHaveTextContent("Lunch with the team")
    expect(useGraphStore.getState().nodes.find(({ id }) => id === "n3")?.lastContact).toBe(today)
  })

  it("corrects a logged contact's note and response", async () => {
    const user = userEvent.setup()
    loadNetwork("n2")
    renderPanel()

    await user.click(screen.getByRole("button", { name: "Edit" }))
    const note = screen.getByRole("textbox", { name: "What happened?" })
    await user.clear(note)
    await user.type(note, "Coffee and a long walk")
    await user.click(screen.getByRole("radio", { name: "Neutral" }))
    await user.click(screen.getByRole("button", { name: "Save" }))

    expect(useGraphStore.getState().plan.replies.n2).toEqual([
      { date: "2026-01-10", outcome: "neutral", note: "Coffee and a long walk" },
    ])
    expect(rows()[0]).toHaveTextContent("Coffee and a long walk")
  })
})
