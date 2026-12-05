"use client"

import { useEffect } from "react"
import { useTranslations } from "next-intl"

import { toast } from "sonner"

import { BASE_PATH } from "@/lib/base-path"
import { useGraphStore } from "@/store/use-graph-store"

const SCOPE = `${BASE_PATH}/`

export function useServiceWorker() {
  const actionsT = useTranslations("Actions")
  const notificationsT = useTranslations("Notifications")

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return

    const { serviceWorker } = navigator
    let updating = false

    const offerUpdate = (worker: ServiceWorker) =>
      toast(notificationsT("updateReady"), {
        duration: Infinity,
        action: {
          label: actionsT("reload"),
          onClick: async () => {
            updating = true
            await useGraphStore.getState().saveGraphIfDirty()
            worker.postMessage("skipWaiting")
          },
        },
      })

    const reload = () => updating && window.location.reload()

    serviceWorker
      .register(`${SCOPE}sw.js`, { scope: SCOPE })
      .then((registration) => {
        if (registration.waiting && serviceWorker.controller) offerUpdate(registration.waiting)

        registration.addEventListener("updatefound", () => {
          const worker = registration.installing
          worker?.addEventListener("statechange", () => {
            if (worker.state === "installed" && serviceWorker.controller) offerUpdate(worker)
          })
        })
      })
      .catch(() => {})

    serviceWorker.addEventListener("controllerchange", reload)
    return () => serviceWorker.removeEventListener("controllerchange", reload)
  }, [actionsT, notificationsT])
}
