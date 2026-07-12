import { createNavigation } from "next-intl/navigation"

import { routing } from "./routing"

/** Locale-aware navigation helpers bound to the app routing configuration. */
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing)
