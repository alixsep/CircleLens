"use client"

import { useEffect, useRef, useState } from "react"
import { useLocale, useTranslations } from "next-intl"

import { BarChart3, Crosshair, Focus, Link2, Plus, ScanSearch } from "lucide-react"
import { toast } from "sonner"

import { useFocusOn } from "@/components/focus/use-focus"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { getLocaleDirection } from "@/i18n/locales"
import { EDGE_RENDERING } from "@/lib/graph/canvas/config"
import { drawGraph } from "@/lib/graph/canvas/draw-graph"
import { getPointToEdgeDistance } from "@/lib/graph/canvas/edge-geometry"
import { updatePhysics } from "@/lib/graph/physics"
import { PHYSICS_CONFIG } from "@/lib/graph/physics/config"
import { buildNodeLookups } from "@/lib/graph/physics/node-lookups"
import { DEFAULT_CAMERA, HIT_RADIUS, ME_NODE_ID } from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { AppLocale } from "@/i18n/locales"

type Interaction =
  | { type: "idle" }
  | {
      type: "panning"
      startX: number
      startY: number
      camX: number
      camY: number
    }
  | { type: "dragging-node"; nodeId: string }

type ContextTarget =
  | { type: "empty"; point: { x: number; y: number } }
  | { type: "node"; nodeId: string; label: string }
  | { type: "edge"; edgeId: string }

/**
 * Interactive canvas for editing and viewing the graph.
 *
 * @remarks
 * Pointer handlers read and mutate the Zustand store directly so drag, pan,
 * physics, rendering, and persistence can run inside one animation loop without
 * forcing React to re-render on every frame.
 */
export function GraphCanvas() {
  const graphT = useTranslations("Graph")
  const locale = useLocale() as AppLocale
  const actionsT = useTranslations("Actions")
  const notificationsT = useTranslations("Notifications")
  const selfBadge = graphT("selfBadge")
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const interactionRef = useRef<Interaction>({ type: "idle" })
  const [contextTarget, setContextTarget] = useState<ContextTarget | null>(null)
  const focusOn = useFocusOn()

  // Track touch state for pinch-zoom
  const lastTouchDistanceRef = useRef<number | null>(null)

  /** Converts viewport-relative canvas coordinates into graph world space. */
  const screenToWorld = (sx: number, sy: number) => {
    const state = useGraphStore.getState()
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }

    const { clientWidth: width, clientHeight: height } = canvas

    return {
      x: (sx - width / 2 - state.camera.x) / state.camera.zoom,
      y: (sy - height / 2 - state.camera.y) / state.camera.zoom,
    }
  }

  /** Returns the topmost node under a world-space point, if any. */
  const findNodeAt = (x: number, y: number) => {
    const state = useGraphStore.getState()
    for (let i = state.nodes.length - 1; i >= 0; i--) {
      const n = state.nodes[i]
      const dx = x - n.x
      const dy = y - n.y
      if (dx * dx + dy * dy <= HIT_RADIUS ** 2) {
        return n
      }
    }
    return null
  }

  /** Returns the topmost edge within a zoom-adjusted screen-space tolerance. */
  const findEdgeAt = (x: number, y: number) => {
    const state = useGraphStore.getState()
    const nodeMap = new Map(state.nodes.map((node) => [node.id, node]))
    const worldTolerance = EDGE_RENDERING.HIT_TOLERANCE / state.camera.zoom

    for (let index = state.edges.length - 1; index >= 0; index -= 1) {
      const edge = state.edges[index]
      const source = nodeMap.get(edge.source)
      const target = nodeMap.get(edge.target)
      if (!source || !target) continue

      if (getPointToEdgeDistance(x, y, source, target) <= worldTolerance) {
        return edge
      }
    }

    return null
  }

  // --- MOUSE HANDLERS ---

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return
    const rect = canvasRef.current!.getBoundingClientRect()
    const sx = e.clientX - rect.left
    const sy = e.clientY - rect.top
    startInteraction(sx, sy, e.clientX, e.clientY)
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    processMove(e.clientX, e.clientY)
  }

  // --- TOUCH HANDLERS (Mobile) ---

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0]
      const rect = canvasRef.current!.getBoundingClientRect()
      const sx = touch.clientX - rect.left
      const sy = touch.clientY - rect.top
      startInteraction(sx, sy, touch.clientX, touch.clientY)
    } else if (e.touches.length === 2) {
      // Initialize pinch zoom
      const dx = e.touches[0].clientX - e.touches[1].clientX
      const dy = e.touches[0].clientY - e.touches[1].clientY
      lastTouchDistanceRef.current = Math.sqrt(dx * dx + dy * dy)
    }
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && interactionRef.current.type !== "idle") {
      const touch = e.touches[0]
      processMove(touch.clientX, touch.clientY)
    } else if (e.touches.length === 2) {
      // Handle Pinch Zoom
      e.preventDefault()
      const rect = canvasRef.current!.getBoundingClientRect()

      const touch1 = e.touches[0]
      const touch2 = e.touches[1]

      const dist = Math.sqrt(
        Math.pow(touch1.clientX - touch2.clientX, 2) + Math.pow(touch1.clientY - touch2.clientY, 2),
      )

      if (lastTouchDistanceRef.current !== null) {
        const delta = dist / lastTouchDistanceRef.current

        // Midpoint of the two fingers in screen space
        const midX = (touch1.clientX + touch2.clientX) / 2 - rect.left
        const midY = (touch1.clientY + touch2.clientY) / 2 - rect.top

        applyZoom(midX, midY, delta)
      }
      lastTouchDistanceRef.current = dist
    }
  }

  const handleTouchEnd = () => {
    lastTouchDistanceRef.current = null
    handleEnd()
  }

  const handleDoubleClick = () => {
    const state = useGraphStore.getState()

    // Deselect selected node and edge
    state.setSelection(null, null)
  }

  const handleContextMenu = (event: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return

    const point = screenToWorld(event.clientX - rect.left, event.clientY - rect.top)
    const node = findNodeAt(point.x, point.y)
    if (node) {
      setContextTarget({ type: "node", nodeId: node.id, label: node.label })
      return
    }

    const edge = findEdgeAt(point.x, point.y)
    setContextTarget(edge ? { type: "edge", edgeId: edge.id } : { type: "empty", point })
  }

  const addPersonAtContextPoint = () => {
    const point = contextTarget?.type === "empty" ? contextTarget.point : undefined
    useGraphStore.getState().addNode(graphT("newNode"), point)
    toast(notificationsT("personAdded"))
  }

  const addRelationshipFromContextNode = () => {
    if (contextTarget?.type !== "node") return

    const state = useGraphStore.getState()
    if (
      state.connectingMode &&
      state.selectedNodeId &&
      state.selectedNodeId !== contextTarget.nodeId
    ) {
      const added = state.addEdge(state.selectedNodeId, contextTarget.nodeId)
      toast(added ? notificationsT("relationshipAdded") : notificationsT("relationshipExists"))
      return
    }

    state.setSelection(contextTarget.nodeId, null)
    state.setConnectingMode(true)
    toast(notificationsT("selectRelationshipTarget"))
  }

  const focusOnContextNode = () => {
    if (contextTarget?.type !== "node") return

    const person = useGraphStore.getState().nodes.find((node) => node.id === contextTarget.nodeId)
    if (person) focusOn(person)
  }

  // --- SHARED LOGIC ---

  /**
   * Starts a node drag, a pan gesture, or completes an active connection.
   *
   * @remarks
   * Connection mode consumes the click when a different target node is hit.
   */
  const startInteraction = (sx: number, sy: number, clientX: number, clientY: number) => {
    const state = useGraphStore.getState()
    const world = screenToWorld(sx, sy)
    const clickedNode = findNodeAt(world.x, world.y)

    if (
      state.connectingMode &&
      state.selectedNodeId &&
      clickedNode &&
      clickedNode.id !== state.selectedNodeId
    ) {
      const added = state.addEdge(state.selectedNodeId, clickedNode.id)
      toast(added ? notificationsT("relationshipAdded") : notificationsT("relationshipExists"))
      return
    }

    if (clickedNode) {
      state.setSelection(clickedNode.id, null)
      state.setDraggedNode(clickedNode.id)
      interactionRef.current = {
        type: "dragging-node",
        nodeId: clickedNode.id,
      }
      return
    }

    const clickedEdge = findEdgeAt(world.x, world.y)
    if (clickedEdge) {
      state.setSelection(null, clickedEdge.id)
      interactionRef.current = { type: "idle" }
      return
    }

    interactionRef.current = {
      type: "panning",
      startX: clientX,
      startY: clientY,
      camX: state.camera.x,
      camY: state.camera.y,
    }
  }

  /** Applies pointer movement to the current interaction state. */
  const processMove = (clientX: number, clientY: number) => {
    const state = useGraphStore.getState()
    const interaction = interactionRef.current

    if (interaction.type === "dragging-node") {
      const rect = canvasRef.current!.getBoundingClientRect()
      const world = screenToWorld(clientX - rect.left, clientY - rect.top)
      const node = state.nodes.find((n) => n.id === interaction.nodeId)
      if (node) {
        node.x = world.x
        node.y = world.y
        node.vx = 0
        node.vy = 0
      }
    }

    if (interaction.type === "panning") {
      const dx = clientX - interaction.startX
      const dy = clientY - interaction.startY
      state.setCamera({
        ...state.camera,
        x: interaction.camX + dx,
        y: interaction.camY + dy,
      })
    }
  }

  /** Ends the active drag or pan gesture and releases physics integration. */
  const handleEnd = () => {
    const state = useGraphStore.getState()
    state.setDraggedNode(null)
    interactionRef.current = { type: "idle" }
  }

  /**
   * Zooms around a fixed screen point so the content under the cursor stays
   * visually anchored.
   */
  const applyZoom = (sx: number, sy: number, factor: number) => {
    const state = useGraphStore.getState()
    const { clientWidth: width, clientHeight: height } = canvasRef.current!
    const camera = state.camera

    const worldX = (sx - width / 2 - camera.x) / camera.zoom
    const worldY = (sy - height / 2 - camera.y) / camera.zoom

    let newZoom = camera.zoom * factor
    newZoom = Math.max(0.1, Math.min(5, newZoom))

    const newCameraX = sx - width / 2 - worldX * newZoom
    const newCameraY = sy - height / 2 - worldY * newZoom

    state.setCamera({ x: newCameraX, y: newCameraY, zoom: newZoom })
  }

  useEffect(() => {
    let animationFrameId: number
    let isMounted = true
    let lastFrameTime: number | null = null
    let accumulatorMs = 0
    let physicsActive = true
    let lastNodes = useGraphStore.getState().nodes
    let lastEdges = useGraphStore.getState().edges
    let highlightKey = ""
    let highlightStartedAt = 0
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")

    const canvas = canvasRef.current
    if (!canvas) return

    const wheelListener = (e: WheelEvent) => {
      e.preventDefault()

      const rect = canvas.getBoundingClientRect()
      const sx = e.clientX - rect.left
      const sy = e.clientY - rect.top

      const zoomFactor = Math.exp(-e.deltaY * 0.001)
      applyZoom(sx, sy, zoomFactor)
    }

    canvas.addEventListener("wheel", wheelListener, { passive: false })

    /**
     * Renders one animation frame, including physics and deferred persistence.
     */
    const loop = (timestamp: number) => {
      if (!isMounted || !canvasRef.current) return

      const ctx = canvasRef.current.getContext("2d")
      if (!ctx) return

      ctx.imageSmoothingEnabled = true

      const state = useGraphStore.getState()
      const canvas = canvasRef.current
      const dpr = window.devicePixelRatio || 1

      if (state.nodes !== lastNodes || state.edges !== lastEdges) {
        lastNodes = state.nodes
        lastEdges = state.edges
        physicsActive = true
      }

      if (state.draggedNodeId) physicsActive = true

      if (lastFrameTime === null) lastFrameTime = timestamp
      const elapsedMs = Math.min(
        timestamp - lastFrameTime,
        PHYSICS_CONFIG.FIXED_STEP_MS * PHYSICS_CONFIG.MAX_STEPS_PER_FRAME,
      )
      lastFrameTime = timestamp
      accumulatorMs += elapsedMs

      if (state.cameraTarget) {
        state.advanceCamera(reducedMotion.matches ? Number.POSITIVE_INFINITY : elapsedMs)
      }

      const { clientWidth, clientHeight } = canvas

      const displayWidth = Math.floor(clientWidth * dpr)
      const displayHeight = Math.floor(clientHeight * dpr)

      if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
        canvas.width = displayWidth
        canvas.height = displayHeight
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      }

      const nodeLookups = buildNodeLookups(state.nodes)

      if (state.connectingMode) {
        accumulatorMs = 0
      } else if (physicsActive) {
        let graphIsMoving = true
        let stepCount = 0

        while (
          accumulatorMs >= PHYSICS_CONFIG.FIXED_STEP_MS &&
          stepCount < PHYSICS_CONFIG.MAX_STEPS_PER_FRAME
        ) {
          graphIsMoving = updatePhysics(state.nodes, state.edges, state.draggedNodeId, nodeLookups)
          accumulatorMs -= PHYSICS_CONFIG.FIXED_STEP_MS
          stepCount += 1
        }

        if (stepCount > 0) physicsActive = graphIsMoving
      } else {
        accumulatorMs = 0
      }

      const highlight = useWorkspaceStore.getState().analysisHighlight
      const nextHighlightKey = highlight
        ? [highlight.color, ...highlight.nodeIds, ...highlight.edgeIds].join("|")
        : ""

      if (nextHighlightKey !== highlightKey) {
        highlightKey = nextHighlightKey
        highlightStartedAt = timestamp
      }

      drawGraph(
        ctx,
        clientWidth,
        clientHeight,
        state.nodes,
        state.edges,
        nodeLookups.nodeMap,
        useGraphStore.getState().camera,
        state.selectedNodeId,
        state.selectedEdgeId,
        document.documentElement.dir === "rtl" ? "rtl" : "ltr",
        selfBadge,
        highlight && {
          highlight,
          age: timestamp - highlightStartedAt,
          animated: !reducedMotion.matches,
        },
      )

      state.saveGraphIfDirty()
      animationFrameId = requestAnimationFrame(loop)
    }

    animationFrameId = requestAnimationFrame(loop)

    return () => {
      isMounted = false
      cancelAnimationFrame(animationFrameId)
      if (canvas) canvas.removeEventListener("wheel", wheelListener)
    }
  }, [selfBadge])

  return (
    <ContextMenu dir={getLocaleDirection(locale)}>
      <ContextMenuTrigger asChild>
        <div
          className="relative h-dvh cursor-grab active:cursor-grabbing"
          onContextMenu={handleContextMenu}
        >
          <canvas
            ref={canvasRef}
            aria-label={graphT("canvasLabel")}
            className="block h-full w-full touch-none"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleEnd}
            onMouseLeave={handleEnd}
            // A native listener is required because React registers wheel handlers as passive.
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
            onDoubleClick={handleDoubleClick}
          />
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        {contextTarget?.type === "empty" && (
          <ContextMenuItem onSelect={addPersonAtContextPoint}>
            <Plus className="size-3.5" /> {actionsT("addPersonHere")}
          </ContextMenuItem>
        )}
        {contextTarget?.type === "node" && (
          <>
            <ContextMenuItem
              onSelect={() => useGraphStore.getState().setSelection(contextTarget.nodeId, null)}
            >
              <ScanSearch className="size-3.5" />
              {actionsT("inspectPerson", { person: contextTarget.label })}
            </ContextMenuItem>
            <ContextMenuItem onSelect={addRelationshipFromContextNode}>
              <Link2 className="size-3.5" />
              {actionsT("addRelationshipFrom", { person: contextTarget.label })}
            </ContextMenuItem>
            {contextTarget.nodeId !== ME_NODE_ID && (
              <ContextMenuItem onSelect={focusOnContextNode}>
                <Crosshair className="size-3.5" />
                {actionsT("focusOn", { person: contextTarget.label })}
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
        {contextTarget?.type === "empty" && (
          <>
            <ContextMenuSeparator />
            <ContextMenuItem onSelect={() => useWorkspaceStore.getState().openAnalysis()}>
              <BarChart3 className="size-3.5" /> {actionsT("analyze")}
            </ContextMenuItem>
            <ContextMenuItem
              onSelect={() => useGraphStore.getState().glideCameraTo(DEFAULT_CAMERA)}
            >
              <Focus className="size-3.5" /> {actionsT("resetView")}
            </ContextMenuItem>
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  )
}
