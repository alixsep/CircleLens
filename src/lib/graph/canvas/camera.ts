import { CAMERA_MOTION } from "./config"

import type { Camera } from "@/lib/graph/structure"

export function centerCameraOn(camera: Camera, point: { x: number; y: number }): Camera {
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
