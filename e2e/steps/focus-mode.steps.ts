import { expect } from "@playwright/test"
import { createBdd } from "playwright-bdd"

import { getSavedGraph, openView } from "../support/workspace"

import type { Page } from "@playwright/test"

const { When, Then } = createBdd()

async function getSavedFocusLabel(page: Page) {
  const graph = await getSavedGraph(page)
  const focus = graph?.plan.focus
  const personId = focus && "personId" in focus ? focus.personId : null

  return graph?.nodes.find((node) => node.id === personId)?.label ?? null
}

When("I focus on {string} from the context menu", async ({ page }, label: string) => {
  await page.getByRole("menuitem", { name: `Focus on ${label}` }).click()
})

When("I open focus", async ({ page }) => {
  await openView(page, "Focus")
})

When("I exit focus", async ({ page }) => {
  await page.getByRole("button", { name: "Exit focus" }).click()
})

Then(
  "I should see a route to {string} through {string}",
  async ({ page }, target: string, door: string) => {
    await expect(page.getByRole("list", { name: `Routes to ${target}` })).toContainText(door)
  },
)

Then("I should be told I am connected to {string}", async ({ page }, label: string) => {
  await expect(page.getByText(`You're connected to ${label}.`)).toBeVisible()
})

Then("the saved browser plan should focus on {string}", async ({ page }, label: string) => {
  await expect.poll(() => getSavedFocusLabel(page)).toBe(label)
})

Then("the saved browser plan should have no focus", async ({ page }) => {
  await expect.poll(() => getSavedFocusLabel(page)).toBeNull()
})
