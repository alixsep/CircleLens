import { create } from "zustand"

import { readItem, writeItem } from "@/lib/storage"

const ALLOWED_STORAGE_KEY = "circlelens_agent_allowed"

export type AgentStatus =
  "off" | "standby" | "waiting" | "connected" | "blocked" | "replaced" | "outdated"

interface AgentState {
  allowed: boolean
  status: AgentStatus
  restoreAllowed: () => void
  setAllowed: (allowed: boolean) => void
  setStatus: (status: AgentStatus) => void
}

export const useAgentStore = create<AgentState>((set) => ({
  allowed: false,
  status: "off",
  restoreAllowed: () => {
    const allowed = readItem(localStorage, ALLOWED_STORAGE_KEY) === "true"
    set({ allowed, status: allowed ? "standby" : "off" })
  },
  setAllowed: (allowed) => {
    writeItem(localStorage, ALLOWED_STORAGE_KEY, String(allowed))
    set({ allowed, status: allowed ? "standby" : "off" })
  },
  setStatus: (status) => set({ status }),
}))
