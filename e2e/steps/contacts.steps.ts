import { expect } from "@playwright/test"
import { createBdd } from "playwright-bdd"

const { When, Then } = createBdd()

const toVCard = (name: string, index: number) => [
  "BEGIN:VCARD",
  "VERSION:3.0",
  `FN:${name}`,
  `TEL:+1 555 010 ${1000 + index}`,
  "END:VCARD",
]

When("I import the contacts {string}", async ({ page }, names: string) => {
  const cards = names.split(", ").flatMap(toVCard).join("\r\n")

  await page.locator('input[accept*=".vcf"]').setInputFiles({
    name: "contacts.vcf",
    mimeType: "text/vcard",
    buffer: Buffer.from(cards),
  })
  await expect(page.getByRole("dialog", { name: "Import contacts" })).toBeVisible()
})

When("I add {string} from the contact import", async ({ page }, name: string) => {
  const dialog = page.getByRole("dialog", { name: "Import contacts" })

  await dialog.getByText(name).click()
  await dialog.getByRole("button", { name: "Add 1 person" }).click()
  await expect(dialog).toBeHidden()
})

When("I write the note {string}", async ({ page }, note: string) => {
  await page.getByRole("textbox", { name: "Notes" }).fill(note)
})

When("I search for {string}", async ({ page }, query: string) => {
  await page.getByRole("combobox", { name: "Search people and notes" }).fill(query)
})

Then("the contact import should offer only {string}", async ({ page }, name: string) => {
  const dialog = page.getByRole("dialog", { name: "Import contacts" })

  await expect(dialog.getByText("1 new · 1 already on your map")).toBeVisible()
  await expect(dialog.getByRole("checkbox")).toHaveCount(2)
  await expect(dialog.getByText(name)).toBeVisible()
})

Then(
  "the search should show {string} because of {string}",
  async ({ page }, name: string, match: string) => {
    const option = page.getByRole("option", { name: new RegExp(name) })

    await expect(option).toBeVisible()
    await expect(option.locator("mark")).toHaveText(match)
  },
)
