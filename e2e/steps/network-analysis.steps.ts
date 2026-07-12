import { expect } from "@playwright/test"
import { createBdd } from "playwright-bdd"

const { When, Then } = createBdd()

When("I open network analysis", async ({ page }) => {
  await page.getByRole("button", { name: "Analyze" }).click()
  await expect(page.getByRole("heading", { name: "Network Analysis" })).toBeVisible()
})

When("I inspect the {string} recommendation", async ({ page }, title: string) => {
  await page.getByRole("button", { name: new RegExp(title, "i") }).click()
})

When("I move the interest balance toward social", async ({ page }) => {
  const triangle = page.getByRole("application", { name: /^Goal balance:/ })
  await triangle.focus()
  await triangle.press("ArrowRight")
  await triangle.press("ArrowRight")
  await triangle.press("ArrowRight")
  await triangle.press("ArrowRight")
})

When("I enable twelfth-proportion snapping", async ({ page }) => {
  const magnet = page.getByRole("button", { name: "Snap to twelfth proportions" })
  if ((await magnet.getAttribute("aria-pressed")) !== "true") await magnet.click()
})

When("I go back from network analysis", async ({ page }) => {
  await page.getByRole("button", { name: "Back to Quick Guide" }).click()
})

Then("I should see six recommendation lenses", async ({ page }) => {
  for (const title of [
    "Goal fit",
    "Warm path",
    "Bridge resilience",
    "Reciprocity gap",
    "Dormant tie",
    "Network coverage",
  ]) {
    await expect(page.getByRole("button", { name: new RegExp(title, "i") })).toBeVisible()
  }
})

Then("goal fit should recommend {string}", async ({ page }, person: string) => {
  await page.getByRole("button", { name: /Goal fit/i }).click()
  await expect(page.getByText(new RegExp(`Prioritize ${person}:`))).toBeVisible()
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

Then(
  "the warm path should connect {string} to {string}",
  async ({ page }, intermediary: string, person: string) => {
    await expect(
      page.getByText(new RegExp(`Reach ${person} through ${intermediary}`)),
    ).toBeVisible()
  },
)
