import { expect } from "@playwright/test"
import { createBdd } from "playwright-bdd"

import { getEdgesBetweenLabels } from "../support/graph-data"
import { getSavedGraph, openView } from "../support/workspace"

import type { Page } from "@playwright/test"

const { When, Then } = createBdd()

async function openWeeklyPlan(page: Page) {
  await openView(page, "Act")
  await expect(page.getByRole("heading", { name: "Weekly Plan" })).toBeVisible()
}

async function markMove(page: Page, title: string, outcome: string) {
  await page
    .getByRole("listitem")
    .filter({ hasText: title })
    .getByRole("button", { name: outcome })
    .click()
}

When("I open the weekly plan", async ({ page }) => openWeeklyPlan(page))

When("I mark the move {string} as {string}", async ({ page }, title: string, outcome: string) =>
  markMove(page, title, outcome),
)

When(
  "I mark the move {string} as {string} in another tab",
  async ({ page, context }, title: string, outcome: string) => {
    const otherTab = await context.newPage()
    await otherTab.goto(page.url())
    await openWeeklyPlan(otherTab)
    await markMove(otherTab, title, outcome)
  },
)

When("I skip the move {string}", async ({ page }, title: string) => {
  await page
    .getByRole("listitem")
    .filter({ hasText: title })
    .getByRole("button", { name: "Skip this week" })
    .click()
})

When("I undo the recorded move", async ({ page }) => {
  await page.getByRole("button", { name: "Undo" }).click()
})

When("I choose {int} moves per week", async ({ page }, count: number) => {
  await page
    .getByRole("radiogroup", { name: "Moves per week" })
    .getByRole("radio", { name: String(count) })
    .click()
})

Then("this week should be on day {int}", async ({ page }, day: number) => {
  await expect(page.getByText(`Day ${day} of 7`)).toBeVisible()
})

Then("I should see the move {string}", async ({ page }, title: string) => {
  await expect(page.getByRole("listitem").filter({ hasText: title })).toBeVisible()
})

Then("I should not see the move {string}", async ({ page }, title: string) => {
  await expect(page.getByRole("listitem").filter({ hasText: title })).toHaveCount(0)
})

Then("I should be told nothing else fits this week", async ({ page }) => {
  await expect(page.getByText("Nothing else fits this week, so this move stays")).toBeVisible()
})

Then("the move {string} should explain {string}", async ({ page }, title: string, fact: string) => {
  await expect(page.getByRole("listitem").filter({ hasText: title })).toContainText(fact)
})

async function countSavedEdges(page: Page, first: string, second: string) {
  const graph = await getSavedGraph(page)

  return graph ? getEdgesBetweenLabels(graph, first, second).length : 0
}

Then(
  "the saved browser graph should connect {string} and {string}",
  async ({ page }, first: string, second: string) => {
    await expect.poll(() => countSavedEdges(page, first, second)).toBe(1)
  },
)

Then(
  "the saved browser graph should not connect {string} and {string}",
  async ({ page }, first: string, second: string) => {
    await expect.poll(() => countSavedEdges(page, first, second)).toBe(0)
  },
)

Then("the move {string} should be open again", async ({ page }, title: string) => {
  const move = page.getByRole("listitem").filter({ hasText: title })

  await expect(move.getByRole("group", { name: "How did they respond?" })).toBeVisible()
})

Then("the actions menu should show {string}", async ({ page }, progress: string) => {
  await expect(page.getByRole("button", { name: "Actions", exact: true })).toContainText(progress)
})

Then(
  "the saved browser plan should allow {int} moves per week",
  async ({ page }, count: number) => {
    await expect.poll(async () => (await getSavedGraph(page))?.plan.movesPerWeek).toBe(count)
  },
)

Then("the saved browser plan should skip {string} this week", async ({ page }, label: string) => {
  await expect
    .poll(async () => {
      const graph = await getSavedGraph(page)
      const person = graph?.nodes.find((node) => node.label === label)

      return Boolean(person && graph?.plan.week?.skipped.includes(person.id))
    })
    .toBe(true)
})
