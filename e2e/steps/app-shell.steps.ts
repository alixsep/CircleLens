import { expect } from "@playwright/test"
import { createBdd } from "playwright-bdd"

import { waitForEnglishWorkspace, waitForPersianWorkspace } from "../support/workspace"

const { Given, When, Then } = createBdd()

Given("I use a mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
})

When("I expand the inspector", async ({ page }) => {
  await page.getByTestId("inspector-toggle").click()
})

When("I choose French from the language menu", async ({ page }) => {
  await page.getByRole("button", { name: "Language" }).click()
  await page.getByRole("menuitemradio", { name: /Français/ }).click()
})

When("I open Persian network analysis", async ({ page }) => {
  await page.getByRole("button", { name: "اقدامات" }).click()
  await page.getByRole("menuitem", { name: "تحلیل" }).click()
})

Then("I should see the English workspace shell", async ({ page }) => {
  await waitForEnglishWorkspace(page)
  await expect(page.getByText("CircleLens", { exact: true })).toBeVisible()
  await expect(page.getByLabel("Interactive relationship network")).toBeVisible()
  await expect(page.getByTestId("inspector-toggle")).toHaveAttribute("aria-expanded", "false")
})

Then("I should see the Persian workspace shell in right-to-left mode", async ({ page }) => {
  await waitForPersianWorkspace(page)
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl")
  await expect(page.getByLabel("شبکه تعاملی روابط")).toBeVisible()
})

Then("the inspector should be collapsed", async ({ page }) => {
  await expect(page.getByTestId("inspector-toggle")).toHaveAttribute("aria-expanded", "false")
  await expect(page.getByTestId("inspector-content")).toHaveClass(/pointer-events-none/)
})

Then("the inspector content should be expanded", async ({ page }) => {
  await expect(page.getByTestId("inspector-toggle")).toHaveAttribute("aria-expanded", "true")
  await expect(page.getByTestId("inspector-content")).not.toHaveClass(/pointer-events-none/)
})

Then("I should see the French workspace shell", async ({ page }) => {
  await expect(page).toHaveURL(/\/fr(?:\/|$)/)
  await expect(page.locator("html")).toHaveAttribute("lang", "fr")
  await expect(page.getByRole("button", { name: "Menu" })).toBeVisible()
  await expect(page.getByLabel("Réseau relationnel interactif")).toBeVisible()
})

Then("the mobile top bar controls should remain available", async ({ page }) => {
  await expect(page.getByRole("button", { name: "Menu" })).toBeVisible()
  await expect(page.getByRole("button", { name: "Add person" })).toBeVisible()
  await expect(page.getByRole("button", { name: "Actions", exact: true })).toBeVisible()
  await expect(page.getByRole("combobox", { name: "Search people" })).toBeVisible()
  await expect(page.getByRole("button", { name: "Language" })).toBeVisible()
})

Then("the mobile bottom inspector should remain inside the viewport", async ({ page }) => {
  const inspector = page.getByTestId("inspector-content").locator("..")
  await expect
    .poll(async () => {
      const box = await inspector.boundingBox()
      return box ? box.y + box.height : Number.POSITIVE_INFINITY
    })
    .toBeLessThanOrEqual(844)

  const box = await inspector.boundingBox()
  if (!box) throw new Error("Inspector is not visible")

  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.width).toBeLessThanOrEqual(390)
})

Then("the localized analysis should remain inside the inspector", async ({ page }) => {
  const content = page.getByTestId("inspector-content")
  const title = page.getByText("لنزهای تصمیم‌گیری", { exact: true })
  await expect(title).toBeVisible()

  const contentBox = await content.boundingBox()
  const titleBox = await title.boundingBox()
  if (!contentBox || !titleBox) throw new Error("Localized analysis is not visible")

  expect(titleBox.x).toBeGreaterThanOrEqual(contentBox.x)
  expect(titleBox.x + titleBox.width).toBeLessThanOrEqual(contentBox.x + contentBox.width)
  expect(await content.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
})

Given("I prefer the inspector docked on the {string}", async ({ page }, dock: string) => {
  await page.addInitScript(
    (value) => localStorage.setItem("circlelens_inspector_dock", value),
    dock,
  )
})

When("I dock the inspector to the {string}", async ({ page }, dock: string) => {
  await page.getByRole("button", { name: "Menu" }).click()
  await page.getByRole("menuitemradio", { name: new RegExp(dock, "i") }).click()
})

When("I toggle {string} in the top bar", async ({ page }, item: string) => {
  await page.getByRole("button", { name: item, exact: true }).click()
})

Then("{string} should be {word} in the top bar", async ({ page }, item: string, state: string) => {
  await expect(page.getByRole("button", { name: item, exact: true })).toHaveAttribute(
    "aria-pressed",
    String(state === "on"),
  )
})

When("I reload the English workspace", async ({ page }) => {
  await page.reload()
  await waitForEnglishWorkspace(page)
})

Then("the inspector should be docked on the {string}", async ({ page }, dock: string) => {
  const inspector = page.getByTestId("inspector-content").locator("..")
  const viewport = page.viewportSize()
  if (!viewport) throw new Error("Viewport size is unknown")

  await expect
    .poll(async () => {
      const box = await inspector.boundingBox()
      if (!box) return false

      const nearEdge = dock === "left" ? box.x < 24 : viewport.width - (box.x + box.width) < 24
      return nearEdge && box.width <= 420 && box.y < 60
    })
    .toBe(true)
})

When("I press {string}", async ({ page }, keys: string) => {
  await page.keyboard.press(keys)
})

When("I type {string}", async ({ page }, text: string) => {
  await page.keyboard.type(text)
})

Then("the new person should be named {string}", async ({ page }, name: string) => {
  const nameField = page.getByTestId("inspector-content").getByRole("textbox", { name: "Name" })
  await expect(nameField).toHaveValue(name)
})

Then("the keyboard shortcuts should include {string}", async ({ page }, label: string) => {
  const dialog = page.getByRole("dialog", { name: "Keyboard shortcuts" })
  await expect(dialog.getByText(label, { exact: true })).toBeVisible()
})
