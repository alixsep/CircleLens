import "@testing-library/jest-dom/vitest"

import { vi } from "vitest"

vi.mock("@/i18n/navigation", () => ({ Link: "a" }))
