"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"

import { BarChart3, Crosshair, Focus, Link2, Plus, ScanSearch } from "lucide-react"
import { toast } from "sonner"

import { useFocusOn } from "@/components/focus/use-focus"
import { useAddPerson } from "@/components/graph/use-add-person"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { useDirection } from "@/i18n/use-direction"
import { DEFAULT_CAMERA, toWorld, zoomAt } from "@/lib/graph/canvas/camera"
import { drawGraph } from "@/lib/graph/canvas/draw-graph"
import { findEdgeAt, findNodeAt } from "@/lib/graph/canvas/hit-test"
import { createSprings } from "@/lib/graph/canvas/springs"
import { PHYSICS, stepPhysics } from "@/lib/graph/physics"
import { ME_NODE_ID } from "@/lib/graph/structure"
import { getTagSpotlight, TAG_COLORS } from "@/lib/graph/tags"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { Camera, Point } from "@/lib/graph/canvas/camera"
import type { GraphRuntimeNode } from "@/lib/graph/structure"
import type { MouseEvent, TouchEvent, TouchList } from "react"

type Interaction =
  | { type: "idle" }
  | { type: "panning"; start: Point; camera: Camera }
  | { type: "dragging"; nodeId: string }

type ContextTarget =
  | { type: "empty"; point: Point }
  | { type: "node"; node: GraphRuntimeNode }
  | { type: "edge"; edgeId: string }

const IDLE: Interaction = { type: "idle" }

function viewportOf(canvas: HTMLCanvasElement) {
  return { width: canvas.clientWidth, height: canvas.clientHeight }
}

function localPoint(canvas: HTMLCanvasElement, clientX: number, clientY: number) {
  const rect = canvas.getBoundingClientRect()
  return { x: clientX - rect.left, y: clientY - rect.top }
}

function worldPoint(canvas: HTMLCanvasElement, clientX: number, clientY: number) {
  const { camera } = useGraphStore.getState()
  return toWorld(camera, viewportOf(canvas), localPoint(canvas, clientX, clientY))
}

function zoomCanvas(canvas: HTMLCanvasElement, clientX: number, clientY: number, factor: number) {
  const { camera, setCamera } = useGraphStore.getState()
  setCamera(zoomAt(camera, viewportOf(canvas), localPoint(canvas, clientX, clientY), factor))
}

function pinchSpan(touches: TouchList) {
  return Math.hypot(
    touches[0].clientX - touches[1].clientX,
    touches[0].clientY - touches[1].clientY,
  )
}

/** Interactions read and mutate the store directly so dragging and physics never re-render React. */
export function GraphCanvas() {
  const graphT = useTranslations("Graph")
  const actionsT = useTranslations("Actions")
  const notificationsT = useTranslations("Notifications")
  const direction = useDirection()
  const selfBadge = graphT("selfBadge")
  const focusOn = useFocusOn()
  const addPerson = useAddPerson()
  const openView = useWorkspaceStore((state) => state.openView)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const interactionRef = useRef<Interaction>(IDLE)
  const pinchRef = useRef<number | null>(null)
  const [contextTarget, setContextTarget] = useState<ContextTarget | null>(null)

  const isPickingTarget = (nodeId: string) => {
    const { connectingMode, selectedNodeId } = useGraphStore.getState()
    return connectingMode && selectedNodeId !== null && selectedNodeId !== nodeId
  }

  const connectTo = (nodeId: string) => {
    const { addEdge, selectedNodeId } = useGraphStore.getState()
    const added = selectedNodeId !== null && addEdge(selectedNodeId, nodeId)
    toast(notificationsT(added ? "relationshipAdded" : "relationshipExists"))
  }

  const startInteraction = (clientX: number, clientY: number) => {
    const state = useGraphStore.getState()
    const point = worldPoint(canvasRef.current!, clientX, clientY)
    const node = findNodeAt(state.nodes, point)

    if (node && isPickingTarget(node.id)) {
      connectTo(node.id)
    } else if (node) {
      state.setSelection(node.id, null)
      state.setDraggedNode(node.id)
      interactionRef.current = { type: "dragging", nodeId: node.id }
    } else {
      const edge = findEdgeAt(state.edges, state.nodes, point, state.camera.zoom)
      if (edge) state.setSelection(null, edge.id)
      interactionRef.current = edge
        ? IDLE
        : { type: "panning", start: { x: clientX, y: clientY }, camera: state.camera }
    }
  }

  const moveInteraction = (clientX: number, clientY: number) => {
    const interaction = interactionRef.current
    const state = useGraphStore.getState()

    if (interaction.type === "dragging") {
      const node = state.nodes.find(({ id }) => id === interaction.nodeId)
      if (node)
        Object.assign(node, worldPoint(canvasRef.current!, clientX, clientY), { vx: 0, vy: 0 })
    } else if (interaction.type === "panning") {
      state.setCamera({
        ...state.camera,
        x: interaction.camera.x + clientX - interaction.start.x,
        y: interaction.camera.y + clientY - interaction.start.y,
      })
    }
  }

  const endInteraction = () => {
    useGraphStore.getState().setDraggedNode(null)
    interactionRef.current = IDLE
    pinchRef.current = null
  }

  const handleTouchStart = ({ touches }: TouchEvent) => {
    if (touches.length === 1) startInteraction(touches[0].clientX, touches[0].clientY)
    else if (touches.length === 2) pinchRef.current = pinchSpan(touches)
  }

  const handleTouchMove = (event: TouchEvent) => {
    const { touches } = event

    if (touches.length === 1) {
      moveInteraction(touches[0].clientX, touches[0].clientY)
    } else if (touches.length === 2) {
      event.preventDefault()
      const span = pinchSpan(touches)
      if (pinchRef.current !== null) {
        const midX = (touches[0].clientX + touches[1].clientX) / 2
        const midY = (touches[0].clientY + touches[1].clientY) / 2
        zoomCanvas(canvasRef.current!, midX, midY, span / pinchRef.current)
      }
      pinchRef.current = span
    }
  }

  const handleContextMenu = (event: MouseEvent) => {
    const { nodes, edges, camera } = useGraphStore.getState()
    const point = worldPoint(canvasRef.current!, event.clientX, event.clientY)
    const node = findNodeAt(nodes, point)
    const edge = node ? undefined : findEdgeAt(edges, nodes, point, camera.zoom)

    setContextTarget(
      node
        ? { type: "node", node }
        : edge
          ? { type: "edge", edgeId: edge.id }
          : { type: "empty", point },
    )
  }

  const relateFrom = (nodeId: string) => {
    if (isPickingTarget(nodeId)) return connectTo(nodeId)

    const { setSelection, setConnectingMode } = useGraphStore.getState()
    setSelection(nodeId, null)
    setConnectingMode(true)
    toast(notificationsT("selectRelationshipTarget"))
  }

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const springs = createSprings()
    let frame = 0
    let lastTime: number | null = null
    let backlogMs = 0
    let settling = true
    let { nodes: lastNodes, edges: lastEdges } = useGraphStore.getState()
    let highlightKey = ""
    let highlightStart = 0
    let tagScene = {
      sources: [] as unknown[],
      tagColors: new Map<string, string>(),
      spotlight: null as ReturnType<typeof getTagSpotlight>,
    }

    const loop = (time: number) => {
      const state = useGraphStore.getState()
      const elapsedMs = Math.min(
        time - (lastTime ?? time),
        PHYSICS.STEP_MS * PHYSICS.MAX_STEPS_PER_FRAME,
      )
      lastTime = time

      if (state.nodes !== lastNodes || state.edges !== lastEdges || state.draggedNodeId) {
        settling = true
      }
      lastNodes = state.nodes
      lastEdges = state.edges
      if (state.cameraTarget) {
        state.advanceCamera(reducedMotion.matches ? Number.POSITIVE_INFINITY : elapsedMs)
      }

      const viewport = viewportOf(canvas)
      const ratio = window.devicePixelRatio || 1
      const width = Math.floor(viewport.width * ratio)
      const height = Math.floor(viewport.height * ratio)
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      }

      const nodeById = new Map(state.nodes.map((node) => [node.id, node]))
      backlogMs = settling && !state.connectingMode ? backlogMs + elapsedMs : 0
      for (
        let step = 0;
        backlogMs >= PHYSICS.STEP_MS && step < PHYSICS.MAX_STEPS_PER_FRAME;
        step++
      ) {
        settling = stepPhysics(state.nodes, state.edges, nodeById, state.draggedNodeId)
        backlogMs -= PHYSICS.STEP_MS
      }

      const { analysisHighlight: highlight, tagFilter, display } = useWorkspaceStore.getState()
      const sources = [state.nodes, state.edges, state.tags, tagFilter]
      if (sources.some((source, index) => source !== tagScene.sources[index])) {
        tagScene = {
          sources,
          tagColors: new Map(state.tags.map((tag) => [tag.id, TAG_COLORS[tag.color]])),
          spotlight: tagFilter ? getTagSpotlight(state.nodes, state.edges, tagFilter) : null,
        }
      }
      const nextHighlightKey = highlight
        ? [highlight.color, ...highlight.nodeIds, ...highlight.edgeIds].join("|")
        : ""
      if (nextHighlightKey !== highlightKey) {
        highlightKey = nextHighlightKey
        highlightStart = time
      }

      springs.advance(reducedMotion.matches ? Number.POSITIVE_INFINITY : elapsedMs)
      drawGraph(ctx, viewport, {
        nodes: state.nodes,
        edges: state.edges,
        nodeById,
        camera: useGraphStore.getState().camera,
        selectedNodeId: state.selectedNodeId,
        selectedEdgeId: state.selectedEdgeId,
        direction,
        selfBadge,
        highlight: highlight && {
          highlight,
          age: time - highlightStart,
          animated: !reducedMotion.matches,
        },
        spotlight: highlight?.spotlight
          ? { nodeIds: new Set(highlight.nodeIds), edgeIds: new Set(highlight.edgeIds) }
          : tagScene.spotlight,
        tagColors: tagScene.tagColors,
        rings: display.rings,
        tags: display.tags,
        ease: springs.ease,
      })

      void state.saveGraphIfDirty()
      frame = requestAnimationFrame(loop)
    }

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault()
      zoomCanvas(canvas, event.clientX, event.clientY, Math.exp(-event.deltaY * 0.001))
    }

    // React attaches wheel listeners as passive, which would ignore preventDefault.
    canvas.addEventListener("wheel", handleWheel, { passive: false })
    frame = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(frame)
      canvas.removeEventListener("wheel", handleWheel)
    }
  }, [direction, selfBadge])

  return (
    <ContextMenu dir={direction}>
      <ContextMenuTrigger asChild>
        <div
          className="relative h-dvh cursor-grab active:cursor-grabbing"
          onContextMenu={handleContextMenu}
        >
          <canvas
            ref={canvasRef}
            aria-label={graphT("canvasLabel")}
            className="block h-full w-full touch-none"
            onMouseDown={(event) =>
              event.button === 0 && startInteraction(event.clientX, event.clientY)
            }
            onMouseMove={(event) => moveInteraction(event.clientX, event.clientY)}
            onMouseUp={endInteraction}
            onMouseLeave={endInteraction}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={endInteraction}
            onTouchCancel={endInteraction}
            onDoubleClick={() => useGraphStore.getState().setSelection(null, null)}
          />
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent onCloseAutoFocus={(event) => event.preventDefault()}>
        {contextTarget?.type === "empty" && (
          <>
            <ContextMenuItem onSelect={() => addPerson(contextTarget.point)}>
              <Plus className="size-3.5" /> {actionsT("addPersonHere")}
            </ContextMenuItem>
            <ContextMenuSeparator />
            <ContextMenuItem onSelect={() => openView("analysis")}>
              <BarChart3 className="size-3.5" /> {actionsT("analyze")}
            </ContextMenuItem>
            <ContextMenuItem
              onSelect={() => useGraphStore.getState().glideCameraTo(DEFAULT_CAMERA)}
            >
              <Focus className="size-3.5" /> {actionsT("resetView")}
            </ContextMenuItem>
          </>
        )}
        {contextTarget?.type === "node" && (
          <>
            <ContextMenuItem
              onSelect={() => useGraphStore.getState().setSelection(contextTarget.node.id, null)}
            >
              <ScanSearch className="size-3.5" />
              {actionsT("inspectPerson", { person: contextTarget.node.label })}
            </ContextMenuItem>
            <ContextMenuItem onSelect={() => relateFrom(contextTarget.node.id)}>
              <Link2 className="size-3.5" />
              {actionsT("addRelationshipFrom", { person: contextTarget.node.label })}
            </ContextMenuItem>
            {contextTarget.node.id !== ME_NODE_ID && (
              <ContextMenuItem onSelect={() => focusOn({ personId: contextTarget.node.id })}>
                <Crosshair className="size-3.5" />
                {actionsT("focusOn", { person: contextTarget.node.label })}
              </ContextMenuItem>
            )}
          </>
        )}
        {contextTarget?.type === "edge" && (
          <ContextMenuItem
            onSelect={() => useGraphStore.getState().setSelection(null, contextTarget.edgeId)}
          >
            <ScanSearch className="size-3.5" /> {actionsT("inspectRelationship")}
          </ContextMenuItem>
        )}
      </ContextMenuContent>
    </ContextMenu>
  )
}
