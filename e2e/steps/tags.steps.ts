import { expect, type Page } from "@playwright/test"
import { createBdd } from "playwright-bdd"

import { createFollowUpGraph } from "../support/graph-data"
import {
  getSavedGraph,
  openWorkspace,
  seedGraph,
  waitForEnglishWorkspace,
} from "../support/workspace"

const { Given, When, Then } = createBdd()

const quickAdd = (page: Page) => page.getByRole("dialog", { name: "Met someone" })

When("I open quick add", async ({ page }) => {
  await page.keyboard.press("m")
  await expect(quickAdd(page)).toBeVisible()
})

When(
  "I add {string} with the contact {string} met through {string} and tagged {string}",
  async ({ page }, name: string, contact: string, via: string, tag: string) => {
    const dialog = quickAdd(page)

    await dialog.getByRole("textbox", { name: "Name" }).fill(name)
    await dialog.getByRole("textbox", { name: "Contact" }).fill(contact)
    await dialog.getByRole("button", { name: /Met through/ }).click()
    await page.getByRole("combobox", { name: "Search people" }).fill(via)
    await page.getByRole("option", { name: via }).click()
    await dialog.getByRole("button", { name: "Tag" }).click()
    await page.getByRole("combobox", { name: "Find or create a tag" }).fill(tag)
    await page.getByRole("option", { name: `Create “${tag}”` }).click()
    await page.keyboard.press("Escape")
    await dialog.getByRole("button", { name: "Add", exact: true }).click()

    await expect(dialog.getByText(`Added ${name}`)).toBeVisible()
  },
)

When("I add {string} with the same context", async ({ page }, name: string) => {
  const nameField = quickAdd(page).getByRole("textbox", { name: "Name" })

  await nameField.fill(name)
  await nameField.press("Enter")
  await expect(quickAdd(page).getByText(new RegExp(`Added .*${name}`))).toBeVisible()
})

When("I quick add {string}", async ({ page }, name: string) => {
  const nameField = quickAdd(page).getByRole("textbox", { name: "Name" })

  await nameField.fill(name)
  await nameField.press("Enter")
  await expect(quickAdd(page).getByText(new RegExp(`Added .*${name}`))).toBeVisible()
})

When(
  "I quick add {string} whom I only heard of through {string}, tagged {string}",
  async ({ page }, name: string, via: string, tag: string) => {
    const dialog = quickAdd(page)

    await dialog.getByRole("textbox", { name: "Name" }).fill(name)
    await dialog.getByRole("button", { name: /Met through/ }).click()
    await page.getByRole("combobox", { name: "Search people" }).fill(via)
    await page.getByRole("option", { name: via }).click()
    await dialog.getByRole("checkbox", { name: /Haven't met them yet/ }).click()
    await dialog.getByRole("button", { name: "Tag" }).click()
    await page.getByRole("combobox", { name: "Find or create a tag" }).fill(tag)
    await page.getByRole("option", { name: `Create “${tag}”` }).click()
    await page.keyboard.press("Escape")
    await dialog.getByRole("button", { name: "Add", exact: true }).click()

    await expect(dialog.getByText(new RegExp(`Added .*${name}`))).toBeVisible()
  },
)

When("I focus on everyone tagged {string}", async ({ page }, tag: string) => {
  await page
    .getByRole("region", { name: "Or reach anyone with a tag" })
    .getByRole("button", { name: new RegExp(`^${tag}`) })
    .click()
  await expect(page.getByRole("heading", { name: tag })).toBeVisible()
})

Then("the route should lead to {string}", async ({ page }, name: string) => {
  await expect(page.getByRole("list", { name: /Routes to/ })).toContainText(name)
})

When("I close quick add", async ({ page }) => {
  await quickAdd(page).getByRole("button", { name: "Done" }).click()
  await expect(quickAdd(page)).toBeHidden()
})

When("I highlight the tag {string}", async ({ page }, tag: string) => {
  await page
    .getByRole("navigation", { name: "Highlight people by tag" })
    .getByRole("button", { name: tag })
    .click()
})

Then(
  "{string} should be saved tagged {string} and connected to {string}",
  async ({ page }, name: string, tag: string, via: string) => {
    await expect
      .poll(async () => {
        const graph = await getSavedGraph(page)
        const byLabel = (label: string) => graph?.nodes.find((node) => node.label === label)
        const person = byLabel(name)
        const tagId = graph?.tags.find((candidate) => candidate.name === tag)?.id
        const tied = graph?.edges.some(
          (edge) => edge.source === byLabel(via)?.id && edge.target === person?.id,
        )

        return Boolean(tagId && person?.tags?.includes(tagId) && tied)
      })
      .toBe(true)
  },
)

Then(
  "{string} should be saved with the handle {string}",
  async ({ page }, name: string, handle: string) => {
    await expect
      .poll(async () => {
        const graph = await getSavedGraph(page)
        return graph?.nodes.find((node) => node.label === name)?.handles
      })
      .toEqual([handle])
  },
)

Then(
  "the tag {string} should be highlighted for {int} people",
  async ({ page }, tag: string, count: number) => {
    const chip = page
      .getByRole("navigation", { name: "Highlight people by tag" })
      .getByRole("button", { name: tag })

    await expect(chip).toHaveAttribute("aria-pressed", "true")
    await expect(chip).toContainText(`${count}`)
  },
)

When("I move the tag legend down", async ({ page }) => {
  const grip = page.getByRole("button", { name: "Move legend" })

  await grip.focus()
  for (let step = 0; step < 4; step++) await grip.press("ArrowDown")
})

Then("the tag legend should stay lower on the map", async ({ page }) => {
  const grip = page.getByRole("button", { name: "Move legend" })

  await expect.poll(async () => (await grip.boundingBox())?.y ?? 0).toBeGreaterThan(100)
})

const followUp = (page: Page, name: string) =>
  page.getByRole("button", { name: `${name} Met yesterday · follow up` })

Given(
  "I open the English workspace with {string} met yesterday",
  async ({ page }, name: string) => {
    await seedGraph(page, createFollowUpGraph(name))
    await openWorkspace(page)
    await waitForEnglishWorkspace(page)
  },
)

Then(
  "I should be asked to follow up with {string}, met yesterday",
  async ({ page }, name: string) => {
    await expect(followUp(page, name)).toBeVisible()
  },
)

When("I follow up with {string} as a warm response", async ({ page }, name: string) => {
  await followUp(page, name).click()
  await page.getByRole("button", { name: "Log: Warm response" }).click()
})

Then("{string} should no longer need a follow-up", async ({ page }, name: string) => {
  await expect
    .poll(async () => {
      const graph = await getSavedGraph(page)
      const person = graph?.nodes.find((node) => node.label === name)
      return person && !person.followUp
    })
    .toBe(true)
})
