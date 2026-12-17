"use client"

import { useEffect, useRef, useState } from "react"

import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { Point } from "@/lib/graph/canvas/camera"
import type { KeyboardEvent, PointerEvent } from "react"

const EDGE_GAP = 8
const TOP_LIMIT = 44
const KEY_STEP = 16
const ARROWS: Partial<Record<string, Point>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
}
const HOME = { x: 0, y: 0 }

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

function keepInView(element: HTMLElement, shown: Point, next: Point): Point {
  const { left, right, top, bottom } = element.getBoundingClientRect()

  return {
    x: clamp(next.x, shown.x + EDGE_GAP - left, shown.x + innerWidth - EDGE_GAP - right),
    y: clamp(next.y, shown.y + TOP_LIMIT - top, shown.y + innerHeight - EDGE_GAP - bottom),
  }
}

type Drag = { pointer: Point; from: Point; offset: Point }

export function useLegendDrag() {
  const ref = useRef<HTMLDivElement>(null)
  const saved = useWorkspaceStore((state) => state.legendOffset)
  const setLegendOffset = useWorkspaceStore((state) => state.setLegendOffset)
  const [drag, setDrag] = useState<Drag | null>(null)
  const offset = drag?.offset ?? saved
  const moveTo = (next: Point) => (ref.current ? keepInView(ref.current, offset, next) : next)

  useEffect(() => {
    const refit = () => {
      const { legendOffset } = useWorkspaceStore.getState()
      if (ref.current) setLegendOffset(keepInView(ref.current, legendOffset, legendOffset))
    }

    window.addEventListener("resize", refit)
    return () => window.removeEventListener("resize", refit)
  }, [setLegendOffset])

  const drop = () => {
    if (drag) setLegendOffset(drag.offset)
    setDrag(null)
  }

  return {
    ref,
    offset,
    dragging: drag !== null,
    handle: {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        setDrag({ pointer: { x: event.clientX, y: event.clientY }, from: offset, offset })
      },
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        if (!drag) return

        setDrag({
          ...drag,
          offset: moveTo({
            x: drag.from.x + event.clientX - drag.pointer.x,
            y: drag.from.y + event.clientY - drag.pointer.y,
          }),
        })
      },
      onPointerUp: drop,
      onPointerCancel: drop,
      onDoubleClick: () => setLegendOffset(HOME),
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        const arrow = ARROWS[event.key]
        if (!arrow) return

        event.preventDefault()
        setLegendOffset(
          moveTo({ x: offset.x + arrow.x * KEY_STEP, y: offset.y + arrow.y * KEY_STEP }),
        )
      },
    },
  }
}
