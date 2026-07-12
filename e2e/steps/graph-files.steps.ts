import { readFile } from "node:fs/promises"

import { type Download, expect, type Page } from "@playwright/test"
import { createBdd } from "playwright-bdd"

import { createSingleNodeGraph, type GraphData, type GraphNode } from "../support/graph-data"
import {
  getRawRecoveryGraph,
  getRawSavedGraph,
  getSavedGraph,
  waitForEnglishWorkspace,
} from "../support/workspace"

const { When, Then } = createBdd()

const downloads = new WeakMap<Page, Promise<Download>>()

async function importGraphFile(page: Page, graph: GraphData | string, fileName = "graph.json") {
  await page.locator('input[type="file"]').setInputFiles({
    name: fileName,
    mimeType: "application/json",
    buffer: Buffer.from(typeof graph === "string" ? graph : JSON.stringify(graph)),
  })
}

When("I import a graph containing node {string}", async ({ page }, label: string) => {
  await importGraphFile(page, createSingleNodeGraph(label))
})

When("I try to import an invalid graph file", async ({ page }) => {
  await importGraphFile(page, "{not-json", "invalid-graph.json")
})

When("I try to import a graph file with out-of-range metrics", async ({ page }) => {
  const graph = createSingleNodeGraph("Invalid Metric")
  graph.nodes[0].W = 9

  await importGraphFile(page, graph, "invalid-metrics-graph.json")
})

When("I save the current layout from the app menu", async ({ page }) => {
  await page.getByRole("button", { name: "Menu" }).click()
  await page.getByRole("menuitem", { name: "Save current layout" }).click()
})

When("I reload the workspace", async ({ page }) => {
  await page.reload()
  await page.waitForLoadState("domcontentloaded")
  await waitForEnglishWorkspace(page)
})

When("I export the graph", async ({ page }) => {
  const downloadPromise = page.waitForEvent("download")
  downloads.set(page, downloadPromise)

  await page.getByRole("button", { name: "Menu" }).click()
  await page.getByRole("menuitem", { name: "Export" }).click()
})

Then("I should see the invalid graph file warning", async ({ page }) => {
  await expect(page.getByText("Invalid graph file format")).toBeVisible()
})

Then("the downloaded graph should contain node {string}", async ({ page }, label: string) => {
  const downloadPromise = downloads.get(page)
  if (!downloadPromise) throw new Error("No graph download was started")

  const download = await downloadPromise
  const path = await download.path()
  if (!path) throw new Error("Downloaded graph file is not available")

  const graph = JSON.parse(await readFile(path, "utf8"))
  expect(graph.nodes.some((node: GraphNode) => node.label === label)).toBe(true)
})

Then("the saved browser graph should contain node {string}", async ({ page }, label: string) => {
  await expect
    .poll(async () => {
      const graph = await getSavedGraph(page)

      return graph?.nodes.some((node) => node.label === label) ?? false
    })
    .toBe(true)
})

Then("the malformed saved graph should be preserved for recovery", async ({ page }) => {
  await expect.poll(async () => getRawSavedGraph(page)).toBe("{not-json")
  await expect.poll(async () => getRawRecoveryGraph(page)).toBe("{not-json")
})
