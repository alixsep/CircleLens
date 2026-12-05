const VERSION = "dev"
const ASSETS = []
const PREFIX = "circlelens-"
const CACHE = `${PREFIX}${VERSION}`
const SCOPE = new URL(self.registration.scope).pathname

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: "reload" })))),
  )
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(PREFIX) && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener("message", (event) => {
  if (event.data === "skipWaiting") self.skipWaiting()
})

self.addEventListener("fetch", (event) => {
  const { request } = event
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(request, { ignoreSearch: true })
      if (cached) return cached

      try {
        return await fetch(request)
      } catch (error) {
        const fallback = request.mode === "navigate" && (await cache.match(SCOPE))
        if (fallback) return fallback
        throw error
      }
    }),
  )
})
