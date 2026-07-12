import { expect } from "@playwright/test"
import { createBdd } from "playwright-bdd"

import { getEdgesBetweenLabels, toEdgeStrength } from "../support/graph-data"
import { getSavedGraph, setSliderValue } from "../support/workspace"

const { When, Then } = createBdd()

When("I open the inspector relationship {string}", async ({ page }, label: string) => {
  await page.getByRole("button", { name: `Connections: ${label}` }).click()
  await expect(page.getByRole("heading", { name: "Relationship" })).toBeVisible()
})

When("I return from the connection inspector", async ({ page }) => {
  await page.getByRole("button", { name: "Back to Node" }).click()
})

When("I set the selected connection strength to {int}", async ({ page }, strength: number) => {
  await setSliderValue(page, "Strength", strength)
})

When(
  "I set leverage from {string} to {string} to {int}",
  async ({ page }, sourceLabel: string, targetLabel: string, leverage: number) => {
    await setSliderValue(page, `How ${sourceLabel} feels about ${targetLabel}`, leverage)
  },
)

When("I confirm deleting the selected connection", async ({ page }) => {
  await page.getByRole("button", { name: "Delete" }).click()
  await expect(page.getByRole("button", { name: /Are you sure\?/ })).toBeDisabled()
  await page.waitForTimeout(3_100)
  await page.getByRole("button", { name: "Delete" }).click()
})

Then("I should see connection cards ordered {string}", async ({ page }, expectedOrder: string) => {
  const expectedLabels = expectedOrder.split(",").map((label) => label.trim())
  const connectionCards = page.getByRole("button", { name: /^Connections:/ })

  await expect(connectionCards).toHaveCount(expectedLabels.length)

  const connectionLabels = await connectionCards.evaluateAll((buttons) =>
    buttons.map((button) => button.textContent?.trim()),
  )

  expect(connectionLabels).toEqual(expectedLabels)
})

Then("I should see {int} symbolic connection preview arrows", async ({ page }, count: number) => {
  const connectionCards = page.getByRole("button", { name: /^Connections:/ })

  await expect(connectionCards.locator('[data-testid="edge-preview-arrow"]')).toHaveCount(count)
})

Then("I should inspect a connection", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Relationship" })).toBeVisible()
  await expect(page.getByRole("slider", { name: "Strength" })).toBeVisible()
})

Then(
  "the saved browser graph should contain one connection between {string} and {string}",
  async ({ page }, firstLabel: string, secondLabel: string) => {
    await expect
      .poll(async () => {
        const graph = await getSavedGraph(page)

        return graph ? getEdgesBetweenLabels(graph, firstLabel, secondLabel).length : 0
      })
      .toBe(1)
  },
)

Then(
  "the saved browser graph should contain no connection between {string} and {string}",
  async ({ page }, firstLabel: string, secondLabel: string) => {
    await expect
      .poll(async () => {
        const graph = await getSavedGraph(page)

        return graph ? getEdgesBetweenLabels(graph, firstLabel, secondLabel).length : 0
      })
      .toBe(0)
  },
)

Then(
  "the saved browser graph should contain a strength {int} connection between {string} and {string}",
  async ({ page }, strength: number, firstLabel: string, secondLabel: string) => {
    await expect
      .poll(async () => {
        const graph = await getSavedGraph(page)
        if (!graph) return null

        const edges = getEdgesBetweenLabels(graph, firstLabel, secondLabel)

        return edges.length === 1 ? edges[0].type : null
      })
      .toBe(toEdgeStrength(strength))
  },
)

Then(
  "the saved browser graph should still contain nodes {string} and {string}",
  async ({ page }, firstLabel: string, secondLabel: string) => {
    await expect
      .poll(async () => {
        const graph = await getSavedGraph(page)
        const labels = new Set(graph?.nodes.map((node) => node.label) ?? [])

        return labels.has(firstLabel) && labels.has(secondLabel)
      })
      .toBe(true)
  },
)

Then(
  "I should see the connection {string} in the node inspector",
  async ({ page }, label: string) => {
    await expect(page.getByRole("button", { name: `Connections: ${label}` })).toBeVisible()
  },
)

Then("I should see the inner-circle connection description", async ({ page }) => {
  await expect(page.getByText("Solid Thick (Inner Circle)")).toBeVisible()
})

Then(
  "the saved browser graph should contain leverage {int} from {string} to {string}",
  async ({ page }, leverage: number, sourceLabel: string, targetLabel: string) => {
    await expect
      .poll(async () => {
        const graph = await getSavedGraph(page)
        if (!graph) return null

        const source = graph.nodes.find((node) => node.label === sourceLabel)
        const target = graph.nodes.find((node) => node.label === targetLabel)
        if (!source || !target) return null

        const edge = graph.edges.find(
          (candidate) =>
            (candidate.source === source.id && candidate.target === target.id) ||
            (candidate.source === target.id && candidate.target === source.id),
        )
        if (!edge) return null

        return edge.source === source.id
          ? edge.leverage.sourceToTarget
          : edge.leverage.targetToSource
      })
      .toBe(leverage)
  },
)

Then(
  "I should see very negative sentiment from {string} to {string}",
  async ({ page }, sourceLabel: string, targetLabel: string) => {
    await expect(
      page.getByText(`${sourceLabel} feels very negatively toward ${targetLabel}.`),
    ).toBeVisible()
  },
)

Then(
  "I should see very positive sentiment from {string} to {string}",
  async ({ page }, sourceLabel: string, targetLabel: string) => {
    await expect(page.getByText(`${sourceLabel} likes ${targetLabel} very much.`)).toBeVisible()
  },
)
