import { expect } from "@playwright/test"
import { createBdd } from "playwright-bdd"

import {
  chooseConnectionTargetByLabel,
  doubleClickGraphCanvas,
  openGraphNodeContextMenu,
  selectGraphEdgeBetweenLabels,
  selectGraphNodeByLabel,
} from "../support/workspace"

const { When, Then } = createBdd()

When("I select graph node {string} from the canvas", async ({ page }, label: string) => {
  await selectGraphNodeByLabel(page, label)
})

When(
  "I select the graph edge between {string} and {string} from the canvas",
  async ({ page }, firstLabel: string, secondLabel: string) => {
    await selectGraphEdgeBetweenLabels(page, firstLabel, secondLabel)
  },
)

When(
  "I search for {string} and choose {string}",
  async ({ page }, query: string, label: string) => {
    await page.getByRole("combobox", { name: "Search people" }).fill(query)
    await page.getByRole("option", { name: label }).click()
  },
)

When(
  "I search for {string} and focus on {string}",
  async ({ page }, query: string, label: string) => {
    await page.getByRole("combobox", { name: "Search people" }).fill(query)
    await page.getByRole("option", { name: label }).hover()
    await page.getByRole("button", { name: `Focus on ${label}` }).click()
  },
)

When("I clear the graph canvas selection", async ({ page }) => {
  await doubleClickGraphCanvas(page)
})

When("I add a person from the canvas context menu", async ({ page }) => {
  const canvas = page.getByLabel("Interactive relationship network")
  await canvas.click({ button: "right", position: { x: 160, y: 160 } })
  await page.getByRole("menuitem", { name: "Add person here" }).click()
})

When("I open the context menu for graph node {string}", async ({ page }, label: string) => {
  await openGraphNodeContextMenu(page, label)
})

When("I start a relationship from context node {string}", async ({ page }, label: string) => {
  await page.getByRole("menuitem", { name: `Add relationship from ${label}` }).click()
})

When("I start adding a connection from the selected node", async ({ page }) => {
  await page.getByRole("button", { name: "Add Connection" }).click()
  await expect(page.getByRole("button", { name: "Select Target..." })).toBeVisible()
})

When("I cancel adding a connection from the selected node", async ({ page }) => {
  await page.getByRole("button", { name: "Select Target..." }).click()
  await expect(page.getByRole("button", { name: "Add Connection" })).toBeVisible()
})

When(
  "I choose graph node {string} as the connection target on the canvas",
  async ({ page }, label: string) => {
    await chooseConnectionTargetByLabel(page, label)
  },
)

Then("I should return to the network overview", async ({ page }) => {
  await expect(page.getByTestId("inspector-toggle")).toHaveAttribute("aria-expanded", "false")
  await expect(page.getByRole("heading", { name: "Select a person or relationship" })).toBeVisible()
})

Then("I should see the relationship added notification", async ({ page }) => {
  await expect(page.getByText("Relationship added")).toBeVisible()
})

Then("I should see only person-specific context actions", async ({ page }) => {
  await expect(page.getByRole("menuitem", { name: "Inspect Me" })).toBeVisible()
  await expect(page.getByRole("menuitem", { name: "Add relationship from Me" })).toBeVisible()
  await expect(page.getByRole("menuitem", { name: "Analyze" })).toHaveCount(0)
  await expect(page.getByRole("menuitem", { name: "Center view" })).toHaveCount(0)
})
