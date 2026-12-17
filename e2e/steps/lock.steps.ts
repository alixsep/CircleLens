import { expect, type Page } from "@playwright/test"
import { createBdd } from "playwright-bdd"

const { When, Then } = createBdd()

const RECOVERY_KEY_PATTERN = /^([0-9A-Z]{4}-){5}[0-9A-Z]{4}$/
const recoveryKeys = new WeakMap<Page, string>()

When("I lock the map with the passphrase {string}", async ({ page }, passphrase: string) => {
  await page.getByRole("button", { name: "Menu" }).click()
  await page.getByRole("menuitem", { name: "Lock with passphrase" }).click()

  const dialog = page.getByRole("dialog", { name: "Lock with a passphrase" })
  await dialog.getByLabel("New passphrase").fill(passphrase)
  await dialog.getByLabel("Repeat passphrase").fill(passphrase)
  await dialog.getByRole("checkbox").click()
  await dialog.getByRole("button", { name: "Continue" }).click()

  const keyDialog = page.getByRole("dialog", { name: "Save your recovery key" })
  recoveryKeys.set(page, await keyDialog.getByText(RECOVERY_KEY_PATTERN).innerText())
  await keyDialog.getByRole("checkbox").click()
  await keyDialog.getByRole("button", { name: "Lock map" }).click()

  await expect(keyDialog).toBeHidden()
  await expect(page.getByRole("button", { name: "Lock now" })).toBeVisible()
})

When("I lock the map now", async ({ page }) => {
  await page.getByRole("button", { name: "Lock now" }).click()
  await expect(page.getByRole("heading", { name: "CircleLens is locked" })).toBeVisible()
})

When("I reload the page", async ({ page }) => {
  await page.reload()
})

When("I unlock with {string}", async ({ page }, passphrase: string) => {
  await page.getByLabel("Passphrase", { exact: true }).fill(passphrase)
  await page.getByRole("button", { name: "Unlock" }).click()
})

When(
  "I recover the map with my recovery key and the new passphrase {string}",
  async ({ page }, passphrase: string) => {
    await page.getByRole("button", { name: "Forgot your passphrase?" }).click()
    await page.getByLabel("Recovery key").fill(recoveryKeys.get(page) ?? "")
    await page.getByLabel("New passphrase").fill(passphrase)
    await page.getByLabel("Repeat passphrase").fill(passphrase)
    await page.getByRole("button", { name: "Unlock" }).click()
  },
)

When("I erase the map from the lock screen", async ({ page }) => {
  await page.getByRole("button", { name: "Forgot your passphrase?" }).click()
  const erase = page.getByRole("button", { name: "Erase map" })
  await erase.click()
  await expect(erase).toBeEnabled({ timeout: 5000 })
  await erase.click()
})

Then("I should see the lock screen", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "CircleLens is locked" })).toBeVisible({
    timeout: 10_000,
  })
  await expect(page.getByRole("button", { name: "Menu" })).toBeHidden()
})

Then("I should be told the passphrase doesn't match", async ({ page }) => {
  await expect(page.getByText("That passphrase doesn't match.")).toBeVisible()
})

Then("the search should offer {string}", async ({ page }, name: string) => {
  await expect(page.getByRole("option", { name })).toBeVisible()
})

Then(
  "nothing readable about {string} should be left in browser storage",
  async ({ page }, label: string) => {
    const stored = await page.evaluate(() => Object.values(localStorage).join("\n"))
    expect(stored).not.toContain(JSON.stringify(label))
  },
)
