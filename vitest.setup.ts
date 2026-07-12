import "@testing-library/jest-dom/vitest"

import { vi } from "vitest"

vi.mock("next/navigation", () => ({
  notFound: vi.fn(),
  redirect: vi.fn(),
  useParams: () => ({}),
  usePathname: () => "/",
  useRouter: () => ({
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
    push: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}))

vi.mock("@/i18n/navigation", async () => {
  const React = await import("react")
  type LinkProps = Omit<import("react").ComponentPropsWithoutRef<"a">, "href"> & {
    href?: string | { pathname?: string }
  }

  return {
    Link: ({ children, href = "#", ...props }: LinkProps) =>
      React.createElement(
        "a",
        {
          ...props,
          href: typeof href === "string" ? href : (href.pathname ?? "#"),
        },
        children,
      ),
    getPathname: ({ href }: { href: string }) => href,
    redirect: vi.fn(),
    usePathname: () => "/",
    useRouter: () => ({
      back: vi.fn(),
      forward: vi.fn(),
      prefetch: vi.fn(),
      push: vi.fn(),
      refresh: vi.fn(),
      replace: vi.fn(),
    }),
  }
})
