import { notFound } from "next/navigation"

/** Sends unknown nested locale routes to the localized 404 page. */
export default function CatchAllPage() {
  notFound()
}
