import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { EdgeVisualizer } from "@/components/inspector/edge-visualizer"

describe("EdgeVisualizer", () => {
  it("keeps the inspector's symbolic arrow preview", () => {
    render(<EdgeVisualizer edgeType={5} />)

    const line = document.querySelector("line")
    const arrow = screen.getByTestId("edge-preview-arrow")

    expect(line).toHaveAttribute("x2", "95%")
    expect(arrow).toHaveStyle({ borderLeft: "10px solid #fff" })
  })
})
