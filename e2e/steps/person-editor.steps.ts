import { expect } from "@playwright/test"
import { createBdd } from "playwright-bdd"

import { getSavedGraph, setSliderValue } from "../support/workspace"

const { When, Then } = createBdd()

When("I add {string} from the top bar", async ({ page }, name: string) => {
  await page.getByRole("button", { name: "Add person" }).click()
  const dialog = page.getByRole("dialog", { name: "Met someone" })
  await dialog.getByRole("textbox", { name: "Name" }).fill(name)
  await dialog.getByRole("button", { name: "Add", exact: true }).click()
  await dialog.getByRole("button", { name: "Done" }).click()
  await expect(page.getByRole("heading", { name })).toBeVisible()
})

When("I rename the selected node to {string}", async ({ page }, label: string) => {
  await page.getByPlaceholder("Name", { exact: true }).fill(label)
  await expect(page.getByRole("heading", { name: label })).toBeVisible()
})

When(
  "I set the selected node metric {string} to {int}",
  async ({ page }, metricLabel: string, value: number) => {
    await setSliderValue(page, metricLabel, value)
  },
)

When("I delete the selected person from the panel menu", async ({ page }) => {
  await page.getByRole("button", { name: "More actions" }).click()
  await page.getByRole("menuitem", { name: "Delete person" }).click()
  await expect(page.getByRole("menuitem", { name: /Are you sure\?/ })).toBeDisabled()
  await page.waitForTimeout(3_100)
  await page.getByRole("menuitem", { name: "Delete person" }).click()
})

When("I undo from the notification", async ({ page }) => {
  await page.getByRole("button", { name: "Undo" }).click()
})

Then("I should inspect node {string}", async ({ page }, label: string) => {
  await expect(page.getByRole("heading", { name: label })).toBeVisible()
})

Then("the self node name should be editable", async ({ page }) => {
  await expect(page.getByPlaceholder("Name", { exact: true })).toBeEnabled()
})

Then("the self node should not have a delete action", async ({ page }) => {
  await page.getByRole("button", { name: "More actions" }).click()
  await expect(page.getByRole("menuitem", { name: "History" })).toBeVisible()
  await expect(page.getByRole("menuitem", { name: "Delete person" })).toHaveCount(0)
  await page.keyboard.press("Escape")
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
