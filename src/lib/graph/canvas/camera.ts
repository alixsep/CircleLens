import { CAMERA_MOTION, ZOOM_RANGE } from "./config"

export type Camera = { x: number; y: number; zoom: number }
export type Point = { x: number; y: number }
export type Viewport = { width: number; height: number }

export const DEFAULT_CAMERA: Camera = { x: 0, y: 0, zoom: 1 }

export function toWorld(camera: Camera, { width, height }: Viewport, screen: Point): Point {
  return {
    x: (screen.x - width / 2 - camera.x) / camera.zoom,
    y: (screen.y - height / 2 - camera.y) / camera.zoom,
  }
}

export function zoomAt(camera: Camera, viewport: Viewport, screen: Point, factor: number): Camera {
  const anchor = toWorld(camera, viewport, screen)
  const zoom = Math.min(ZOOM_RANGE.max, Math.max(ZOOM_RANGE.min, camera.zoom * factor))

  return {
    x: screen.x - viewport.width / 2 - anchor.x * zoom,
    y: screen.y - viewport.height / 2 - anchor.y * zoom,
    zoom,
  }
}

export function centerCameraOn(camera: Camera, point: Point): Camera {
  return { ...camera, x: -point.x * camera.zoom, y: -point.y * camera.zoom }
}

export function glideCamera(camera: Camera, target: Camera, elapsedMs: number): Camera {
  const progress = 1 - Math.exp(-elapsedMs / CAMERA_MOTION.GLIDE_MS)
  const next = {
    x: camera.x + (target.x - camera.x) * progress,
    y: camera.y + (target.y - camera.y) * progress,
    zoom: camera.zoom + (target.zoom - camera.zoom) * progress,
  }
  const settled =
    Math.hypot(target.x - next.x, target.y - next.y) < CAMERA_MOTION.SETTLE_DISTANCE &&
    Math.abs(target.zoom - next.zoom) < CAMERA_MOTION.SETTLE_ZOOM

  return settled ? target : next
}
