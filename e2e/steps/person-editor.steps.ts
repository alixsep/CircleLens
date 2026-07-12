import { expect } from "@playwright/test"
import { createBdd } from "playwright-bdd"

import { getSavedGraph, setSliderValue } from "../support/workspace"

const { When, Then } = createBdd()

When("I add a new person from the top bar", async ({ page }) => {
  await page.getByRole("button", { name: "Add person" }).click()
  await expect(page.getByRole("heading", { name: "New Node" })).toBeVisible()
})

When("I rename the selected node to {string}", async ({ page }, label: string) => {
  await page.getByPlaceholder("Node Name").fill(label)
  await expect(page.getByRole("heading", { name: label })).toBeVisible()
})

When(
  "I set the selected node metric {string} to {int}",
  async ({ page }, metricLabel: string, value: number) => {
    await setSliderValue(page, metricLabel, value)
  },
)

When("I confirm deleting the selected node", async ({ page }) => {
  await page.getByRole("button", { name: "Delete Node" }).click()
  await expect(page.getByRole("button", { name: /Are you sure\?/ })).toBeDisabled()
  await page.waitForTimeout(3_100)
  await page.getByRole("button", { name: "Delete Node" }).click()
})

Then("I should inspect node {string}", async ({ page }, label: string) => {
  await expect(page.getByRole("heading", { name: label })).toBeVisible()
})

Then("I should see the node inspector empty connections message", async ({ page }) => {
  await expect(page.getByText("No connections.")).toBeVisible()
})

Then("the self node name should be editable", async ({ page }) => {
  await expect(page.getByPlaceholder("Node Name")).toBeEnabled()
})

Then("the self node should not have a delete action", async ({ page }) => {
  await expect(page.getByRole("button", { name: "Delete Node" })).toHaveCount(0)
})

Then(
  "the saved browser graph should contain node {string} with W {int}, R {int}, and S {int}",
  async ({ page }, label: string, W: number, R: number, S: number) => {
    await expect
      .poll(async () => {
        const graph = await getSavedGraph(page)
        const node = graph?.nodes.find((candidate) => candidate.label === label)

        return node ? { W: node.W, R: node.R, S: node.S } : null
      })
      .toEqual({ W, R, S })
  },
)

Then(
  "the saved browser graph should not contain node {string}",
  async ({ page }, label: string) => {
    await expect
      .poll(async () => {
        const graph = await getSavedGraph(page)

        return graph?.nodes.some((node) => node.label === label) ?? false
      })
      .toBe(false)
  },
)
