import { expect, type Page } from "@playwright/test"

import { GRAPH_RECOVERY_STORAGE_KEY, GRAPH_STORAGE_KEY } from "./graph-data"

import type { GraphData, GraphNode } from "./graph-data"

const CANVAS_CLICK_CONFIRMATION_TIMEOUT_MS = 350
const GRAPH_SEED_MARKER_KEY = "circlelens_e2e_graph_seeded"

export async function seedGraph(page: Page, graph: GraphData | null) {
  await page.addInitScript(
    ({ graphData, markerKey, storageKey }) => {
      if (sessionStorage.getItem(markerKey)) return

      sessionStorage.setItem(markerKey, "true")

      if (graphData) {
        localStorage.setItem(storageKey, JSON.stringify(graphData))
      } else {
        localStorage.removeItem(storageKey)
      }
    },
    { graphData: graph, markerKey: GRAPH_SEED_MARKER_KEY, storageKey: GRAPH_STORAGE_KEY },
  )
}

export async function seedRawGraphStorage(page: Page, rawGraph: string) {
  await page.addInitScript(
    ({ markerKey, raw, storageKey }) => {
      if (sessionStorage.getItem(markerKey)) return

      sessionStorage.setItem(markerKey, "true")
      localStorage.setItem(storageKey, raw)
    },
    { markerKey: GRAPH_SEED_MARKER_KEY, raw: rawGraph, storageKey: GRAPH_STORAGE_KEY },
  )
}

export async function openWorkspace(page: Page, path = "/") {
  await page.goto(path)
  await page.waitForLoadState("domcontentloaded")
}

export async function openView(page: Page, name: string) {
  await page.getByRole("button", { name: "Actions" }).click()
  await page.getByRole("menuitem", { name }).click()
}

export async function waitForEnglishWorkspace(page: Page) {
  await expect(page.getByRole("button", { name: "Menu" })).toBeVisible({
    timeout: 10_000,
  })
}

export async function waitForPersianWorkspace(page: Page) {
  await expect(page.getByRole("button", { name: "منو" })).toBeVisible({ timeout: 10_000 })
}

export async function getSavedGraph(page: Page) {
  return page.evaluate((storageKey) => {
    const raw = localStorage.getItem(storageKey)

    return raw ? (JSON.parse(raw) as GraphData) : null
  }, GRAPH_STORAGE_KEY)
}

export async function getRawSavedGraph(page: Page) {
  return page.evaluate((storageKey) => localStorage.getItem(storageKey), GRAPH_STORAGE_KEY)
}

export async function getRawRecoveryGraph(page: Page) {
  return page.evaluate((storageKey) => localStorage.getItem(storageKey), GRAPH_RECOVERY_STORAGE_KEY)
}

type PositionedGraphNode = GraphNode & { x: number; y: number }

async function saveCurrentLayout(page: Page) {
  await page.getByRole("button", { name: "Menu" }).click()
  await page.getByRole("menuitem", { name: "Save current layout" }).click()
}

export async function waitForSavedGraphNode(
  page: Page,
  label: string,
): Promise<PositionedGraphNode> {
  await expect
    .poll(async () => {
      const graph = await getSavedGraph(page)

      return graph?.nodes.some((node) => node.label === label) ?? false
    })
    .toBe(true)

  const graph = await getSavedGraph(page)
  const node = graph?.nodes.find((candidate) => candidate.label === label)
  if (!node) throw new Error(`Saved graph does not contain node "${label}"`)
  const layout = graph?.layout.nodes.find((candidate) => candidate.nodeId === node.id)
  if (!layout) throw new Error(`Saved graph does not contain layout for node "${label}"`)

  return { ...node, x: layout.x, y: layout.y }
}

async function clickGraphNodeByLabel(
  page: Page,
  label: string,
  didHitExpectedNode: () => Promise<boolean>,
) {
  const canvas = page.getByLabel("Interactive relationship network")
  const box = await canvas.boundingBox()
  if (!box) throw new Error("Graph canvas is not visible")

  await saveCurrentLayout(page)

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const node = await waitForSavedGraphNode(page, label)
    await page.mouse.click(box.x + box.width / 2 + node.x, box.y + box.height / 2 + node.y)

    try {
      await expect
        .poll(didHitExpectedNode, { timeout: CANVAS_CLICK_CONFIRMATION_TIMEOUT_MS })
        .toBe(true)
      return
    } catch {
      await page.waitForTimeout(50)
    }
  }

  throw new Error(`Could not click graph node "${label}"`)
}

export async function selectGraphNodeByLabel(page: Page, label: string) {
  await clickGraphNodeByLabel(page, label, async () =>
    page.getByRole("heading", { name: label }).isVisible(),
  )
}

export async function openGraphNodeContextMenu(page: Page, label: string) {
  const canvas = page.getByLabel("Interactive relationship network")
  const box = await canvas.boundingBox()
  if (!box) throw new Error("Graph canvas is not visible")

  await saveCurrentLayout(page)
  const node = await waitForSavedGraphNode(page, label)
  await page.mouse.click(box.x + box.width / 2 + node.x, box.y + box.height / 2 + node.y, {
    button: "right",
  })
}

export async function chooseConnectionTargetByLabel(page: Page, label: string) {
  await clickGraphNodeByLabel(page, label, async () =>
    page.getByRole("button", { name: "Add Connection" }).isVisible(),
  )
}

export async function selectGraphEdgeBetweenLabels(
  page: Page,
  firstLabel: string,
  secondLabel: string,
) {
  const canvas = page.getByLabel("Interactive relationship network")
  const box = await canvas.boundingBox()
  if (!box) throw new Error("Graph canvas is not visible")

  await saveCurrentLayout(page)

  const first = await waitForSavedGraphNode(page, firstLabel)
  const second = await waitForSavedGraphNode(page, secondLabel)
  const midpointX = (first.x + second.x) / 2
  const midpointY = (first.y + second.y) / 2

  await page.mouse.click(box.x + box.width / 2 + midpointX, box.y + box.height / 2 + midpointY)
  await expect(page.getByRole("heading", { name: "Relationship" })).toBeVisible()
}

export async function doubleClickGraphCanvas(page: Page) {
  const canvas = page.getByLabel("Interactive relationship network")
  const box = await canvas.boundingBox()
  if (!box) throw new Error("Graph canvas is not visible")

  await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2)
}

export async function setSliderValue(page: Page, label: string, value: number) {
  const slider = page.getByRole("slider", { name: label })
  const min = Number(await slider.getAttribute("aria-valuemin"))

  await slider.press("Home")

  for (let step = 0; step < value - min; step += 1) {
    await slider.press("ArrowRight")
  }

  await expect(slider).toHaveAttribute("aria-valuenow", `${value}`)
}
