import { beforeEach, describe, expect, it } from "vitest"

import { useWorkspaceStore } from "@/store/use-workspace-store"

describe("useWorkspaceStore", () => {
  beforeEach(() => {
    localStorage.clear()
    useWorkspaceStore.setState({ inspectorDock: "bottom" })
  })

  it("remembers the dock in this browser and restores it", () => {
    useWorkspaceStore.getState().setInspectorDock("right")
    useWorkspaceStore.setState({ inspectorDock: "bottom" })
    useWorkspaceStore.getState().restoreInspectorDock()

    expect(useWorkspaceStore.getState().inspectorDock).toBe("right")
  })

  it("ignores unknown stored docks and keeps the dock through a workspace reset", () => {
    localStorage.setItem("circlelens_inspector_dock", "top")
    useWorkspaceStore.getState().restoreInspectorDock()
    expect(useWorkspaceStore.getState().inspectorDock).toBe("bottom")

    useWorkspaceStore.getState().setInspectorDock("left")
    useWorkspaceStore.getState().resetWorkspace()
    expect(useWorkspaceStore.getState().inspectorDock).toBe("left")
  })
})
