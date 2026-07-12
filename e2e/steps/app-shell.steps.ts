import { expect } from "@playwright/test"
import { createBdd } from "playwright-bdd"

import { waitForEnglishWorkspace, waitForPersianWorkspace } from "../support/workspace"

const { Given, When, Then } = createBdd()

Given("I use a mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
})

Given("I use a tablet viewport", async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 900 })
})

When("I expand the bottom inspector", async ({ page }) => {
  await page.getByTestId("bottom-inspector-toggle").click()
})

When("I choose French from the language menu", async ({ page }) => {
  await page.getByRole("button", { name: "Language" }).click()
  await page.getByRole("menuitemradio", { name: /Français/ }).click()
})

When("I open Persian network analysis", async ({ page }) => {
  await page.getByRole("button", { name: "تحلیل" }).click()
})

Then("I should see the English workspace shell", async ({ page }) => {
  await waitForEnglishWorkspace(page)
  await expect(page.getByText("CircleLens", { exact: true })).toBeVisible()
  await expect(page.getByLabel("Interactive relationship network")).toBeVisible()
  await expect(page.getByTestId("bottom-inspector-toggle")).toHaveAttribute(
    "aria-expanded",
    "false",
  )
})

Then("I should see the Persian workspace shell in right-to-left mode", async ({ page }) => {
  await waitForPersianWorkspace(page)
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl")
  await expect(page.getByLabel("شبکه تعاملی روابط")).toBeVisible()
})

Then("the bottom inspector should be collapsed", async ({ page }) => {
  await expect(page.getByTestId("bottom-inspector-toggle")).toHaveAttribute(
    "aria-expanded",
    "false",
  )
  await expect(page.getByTestId("bottom-inspector-content")).toHaveClass(/pointer-events-none/)
})

Then("the bottom inspector content should be expanded", async ({ page }) => {
  await expect(page.getByTestId("bottom-inspector-toggle")).toHaveAttribute("aria-expanded", "true")
  await expect(page.getByTestId("bottom-inspector-content")).not.toHaveClass(/pointer-events-none/)
})

Then("I should see the French workspace shell", async ({ page }) => {
  await expect(page).toHaveURL(/\/fr(?:\/|$)/)
  await expect(page.locator("html")).toHaveAttribute("lang", "fr")
  await expect(page.getByRole("button", { name: "Menu" })).toBeVisible()
  await expect(page.getByLabel("Réseau relationnel interactif")).toBeVisible()
})

Then("the GitHub topbar link should open the CircleLens repository", async ({ page }) => {
  const link = page.getByRole("link", { name: "GitHub" })

  await expect(link).toHaveAttribute("href", "https://github.com/alixsep/CircleLens")
  await expect(link).toHaveAttribute("target", "_blank")
})

Then("the mobile top bar controls should remain available", async ({ page }) => {
  await expect(page.getByRole("button", { name: "Menu" })).toBeVisible()
  await expect(page.getByRole("button", { name: "Add person" })).toBeVisible()
  await expect(page.getByRole("button", { name: "Analyze" })).toBeVisible()
  await expect(page.getByRole("button", { name: "Language" })).toBeVisible()
})

Then("the mobile bottom inspector should remain inside the viewport", async ({ page }) => {
  const inspector = page.getByTestId("bottom-inspector-content").locator("..")
  await expect
    .poll(async () => {
      const box = await inspector.boundingBox()
      return box ? box.y + box.height : Number.POSITIVE_INFINITY
    })
    .toBeLessThanOrEqual(844)

  const box = await inspector.boundingBox()
  if (!box) throw new Error("Bottom inspector is not visible")

  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.width).toBeLessThanOrEqual(390)
})

Then("the bottom inspector should not overflow horizontally", async ({ page }) => {
  const content = page.getByTestId("bottom-inspector-content")
  const inspector = content.locator("..")
  const box = await inspector.boundingBox()
  if (!box) throw new Error("Bottom inspector is not visible")

  expect(box.x).toBeGreaterThanOrEqual(16)
  expect(box.width).toBeLessThanOrEqual(788)
  expect(await content.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
})

Then("the localized analysis should remain inside the inspector", async ({ page }) => {
  const content = page.getByTestId("bottom-inspector-content")
  const title = page.getByText("لنزهای تصمیم‌گیری", { exact: true })
  await expect(title).toBeVisible()

  const contentBox = await content.boundingBox()
  const titleBox = await title.boundingBox()
  if (!contentBox || !titleBox) throw new Error("Localized analysis is not visible")

  expect(titleBox.x).toBeGreaterThanOrEqual(contentBox.x)
  expect(titleBox.x + titleBox.width).toBeLessThanOrEqual(contentBox.x + contentBox.width)
  expect(await content.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
})
