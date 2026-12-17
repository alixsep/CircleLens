import { expect, type Page } from "@playwright/test"
import { createBdd } from "playwright-bdd"

const { When, Then } = createBdd()

const setupDialog = (page: Page) => page.getByRole("dialog", { name: "Connect an AI agent" })

When("I open the AI agent setup from the menu", async ({ page }) => {
  await page.getByRole("button", { name: "Menu" }).click()
  await page.getByRole("menuitem", { name: "Connect an AI agent" }).click()
})

When("I allow AI agents to connect", async ({ page }) => {
  await setupDialog(page).getByRole("checkbox", { name: "Allow AI agents to connect" }).check()
})

Then("the agent status should read {string}", async ({ page }, status: string) => {
  await expect(setupDialog(page).getByText(status)).toBeVisible()
})

When("I choose {string} in the agent setup", async ({ page }, client: string) => {
  await setupDialog(page).getByRole("radio", { name: client }).click()
})

Then("the agent setup should show a command with {string}", async ({ page }, command: string) => {
  await expect(setupDialog(page).getByText(command)).toBeVisible()
})

Then("the top bar should show the agent status {string}", async ({ page }, status: string) => {
  await expect(page.getByRole("button", { name: status })).toBeVisible()
})
