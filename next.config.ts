import createNextIntlPlugin from "next-intl/plugin"

import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // GitHub Pages serves static files and does not run a Next.js server.
  output: "export",
  // Emit /en/index.html instead of /en.html so GitHub Pages can serve routes.
  trailingSlash: true,
  // configure-pages exposes the repository path during the Actions build.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "",
  images: {
    // GitHub Pages cannot run Next.js' image optimization server.
    unoptimized: true,
  },
}

const withNextIntl = createNextIntlPlugin()
export default withNextIntl(nextConfig)
