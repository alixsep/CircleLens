import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { SliderField } from "@/components/ui/slider-field"

describe("SliderField", () => {
  it("exposes custom slider semantics and keyboard control", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <SliderField
        label="Wealth"
        sliderId="slider-W"
        value={2}
        min={0}
        max={5}
        onChange={onChange}
      />,
    )

    const slider = screen.getByRole("slider", { name: "Wealth" })
    expect(slider).toHaveAttribute("id", "slider-W")
    expect(slider).toHaveAttribute("aria-valuenow", "2")

    slider.focus()
    await user.keyboard("{ArrowRight}{End}{ArrowLeft}{Home}")

    expect(onChange).toHaveBeenNthCalledWith(1, 3)
    expect(onChange).toHaveBeenNthCalledWith(2, 5)
    expect(onChange).toHaveBeenNthCalledWith(3, 1)
    expect(onChange).toHaveBeenNthCalledWith(4, 0)
  })
})
