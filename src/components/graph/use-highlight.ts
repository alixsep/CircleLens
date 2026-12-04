"use client"

import { useEffect } from "react"

import { useWorkspaceStore } from "@/store/use-workspace-store"

import type { AnalysisHighlight } from "@/lib/graph/analysis"

export function useHighlight(highlight: AnalysisHighlight | null) {
  const setHighlight = useWorkspaceStore((state) => state.setAnalysisHighlight)

  useEffect(() => setHighlight(highlight), [highlight, setHighlight])
  useEffect(() => () => setHighlight(null), [setHighlight])
}
