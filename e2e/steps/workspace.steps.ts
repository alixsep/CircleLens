import { createBdd } from "playwright-bdd"

import {
  createAnalysisGraph,
  createBalancedRelationshipGraph,
  createRelationshipGraph,
  createSingleNodeGraph,
  createTwoPersonGraph,
  MALFORMED_GRAPH_STORAGE,
} from "../support/graph-data"
import {
  openWorkspace,
  seedGraph,
  seedRawGraphStorage,
  waitForEnglishWorkspace,
} from "../support/workspace"

import type { GraphEdge } from "../support/graph-data"

const { Given, When } = createBdd()

Given("I start with a fresh browser graph", async ({ page }) => {
  await seedGraph(page, null)
})

Given("my browser has a malformed saved graph", async ({ page }) => {
  await seedRawGraphStorage(page, MALFORMED_GRAPH_STORAGE)
})

Given(
  "I open the English workspace with a saved graph named {string}",
  async ({ page }, label: string) => {
    await seedGraph(page, createSingleNodeGraph(label))
    await openWorkspace(page)
    await waitForEnglishWorkspace(page)
  },
)

Given(
  "I open the English workspace with two unconnected people {string} and {string}",
  async ({ page }, sourceLabel: string, targetLabel: string) => {
    await seedGraph(page, createTwoPersonGraph(sourceLabel, targetLabel))
    await openWorkspace(page)
    await waitForEnglishWorkspace(page)
  },
)

Given(
  "I open the English workspace with a saved reversed-orientation connection between {string} and {string}",
  async ({ page }, sourceLabel: string, targetLabel: string) => {
    await seedGraph(page, createRelationshipGraph(sourceLabel, targetLabel, { reversed: true }))
    await openWorkspace(page)
    await waitForEnglishWorkspace(page)
  },
)

Given("I open the English workspace with balanced relationships", async ({ page }) => {
  await seedGraph(page, createBalancedRelationshipGraph())
  await openWorkspace(page)
  await waitForEnglishWorkspace(page)
})

Given("I open the English workspace with an analyzable network", async ({ page }) => {
  await seedGraph(page, createAnalysisGraph())
  await openWorkspace(page)
  await waitForEnglishWorkspace(page)
})

Given(
  "I open the English workspace with a strength {int} connection between {string} and {string}",
  async ({ page }, strength: number, sourceLabel: string, targetLabel: string) => {
    await seedGraph(
      page,
      createRelationshipGraph(sourceLabel, targetLabel, {
        strength: strength as GraphEdge["type"],
      }),
    )
    await openWorkspace(page)
    await waitForEnglishWorkspace(page)
  },
)

When("I open the English workspace", async ({ page }) => {
  await openWorkspace(page)
  await waitForEnglishWorkspace(page)
})

When("I open the Persian workspace", async ({ page }) => {
  await openWorkspace(page, "/fa")
})
