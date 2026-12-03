import { expect } from "@playwright/test"
import { createBdd } from "playwright-bdd"

import { openView } from "../support/workspace"

const { When, Then } = createBdd()

When("I open network analysis", async ({ page }) => {
  await openView(page, "Analyze")
  await expect(page.getByRole("heading", { name: "Network Analysis" })).toBeVisible()
})

When("I move the interest balance toward wealth", async ({ page }) => {
  const triangle = page.getByRole("application", { name: /^Goal balance:/ })
  await triangle.focus()
  for (let step = 0; step < 4; step += 1) await triangle.press("ArrowLeft")
})

When("I open the {string} lens", async ({ page }, title: string) => {
  await page.getByRole("button", { name: new RegExp(`^${title}`) }).click()
})

When("I go to the next finding", async ({ page }) => {
  await page.getByRole("button", { name: "Next finding" }).click()
})

When("I enable twelfth-proportion snapping", async ({ page }) => {
  const magnet = page.getByRole("button", { name: "Snap to twelfth proportions" })
  if ((await magnet.getAttribute("aria-pressed")) !== "true") await magnet.click()
})

When("I go back to the quick guide", async ({ page }) => {
  await page.getByRole("button", { name: "Back to Quick Guide" }).click()
})

Then(
  "the interest balance should use complete labels and twelfth proportions",
  async ({ page }) => {
    await expect(page.getByText("Wealth", { exact: true })).toBeVisible()
    await expect(page.getByText("Social", { exact: true })).toBeVisible()
    await expect(page.getByText("Status", { exact: true })).toBeVisible()
    await expect(page.getByRole("button", { name: "Snap to twelfth proportions" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    await expect(page.getByRole("application", { name: /^Goal balance:/ })).toHaveAccessibleName(
      "Goal balance: wealth 33 percent, social 33 percent, status 33 percent",
    )
  },
)

Then("I should see the quick guide", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Quick Guide" })).toBeVisible()
})

Then("I should see the six analysis lenses", async ({ page }) => {
  for (const title of [
    "Goal fit",
    "Warm path",
    "Bridge resilience",
    "Reciprocity gap",
    "Dormant tie",
    "Network coverage",
  ]) {
    await expect(page.getByRole("button", { name: new RegExp(`^${title}`) })).toBeVisible()
  }
})

Then("the analysis should say {string}", async ({ page }, text: string) => {
  await expect(page.getByText(text)).toBeVisible()
})
