import { useTranslations } from "next-intl"

import { Trash2 } from "lucide-react"

import { ConfirmableButton } from "@/components/ui/confirmable-button"
import { SliderField } from "@/components/ui/slider-field"
import { LEVERAGE_RANGE } from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"

import { EdgeVisualizer } from "./edge-visualizer"
import { InspectorFooter, InspectorGrid, InspectorSection } from "./inspector-shell"

import type { GraphEdge } from "@/lib/graph/structure"

const STRENGTH_KEYS = {
  1: "sparselyDashedAcquaintance",
  2: "dashedWeakTie",
  3: "solidStandardTie",
  4: "solidMediumStrongTie",
  5: "solidThickInnerCircle",
} as const

const LEVERAGE_KEYS = ["veryNegative", "negative", "neutral", "positive", "veryPositive"] as const

export function EdgeEditor({ edge }: { edge: GraphEdge }) {
  const actionsT = useTranslations("Actions")
  const t = useTranslations("Graph")
  const nodes = useGraphStore((state) => state.nodes)
  const updateEdge = useGraphStore((state) => state.updateEdge)
  const updateEdgeLeverage = useGraphStore((state) => state.updateEdgeLeverage)
  const deleteEdge = useGraphStore((state) => state.deleteEdge)
  const labelOf = (id: string) => nodes.find((node) => node.id === id)?.label ?? t("unknownNode")
  const sourceLabel = labelOf(edge.source)
  const targetLabel = labelOf(edge.target)
  const directions = [
    { direction: "sourceToTarget", source: sourceLabel, target: targetLabel },
    { direction: "targetToSource", source: targetLabel, target: sourceLabel },
  ] as const

  return (
    <InspectorGrid className="@inspector:h-62 @inspector:grid-cols-2">
      <InspectorSection className="flex flex-col justify-center gap-3">
        {directions.map(({ direction, source, target }) => {
          const value = edge.leverage[direction]

          return (
            <div key={direction} className="flex min-w-0 flex-col items-center">
              <SliderField
                label={t("leverageDirectionLabel", { source, target })}
                value={value}
                min={LEVERAGE_RANGE.min}
                max={LEVERAGE_RANGE.max}
                onChange={(next) => updateEdgeLeverage(edge.id, direction, next)}
              />
              <p className="text-text-muted text-app-sm w-full pt-2 text-center leading-relaxed italic">
                {t(`leverageDescriptions.${LEVERAGE_KEYS[value - LEVERAGE_RANGE.min]}`, {
                  source,
                  target,
                })}
              </p>
            </div>
          )
        })}
      </InspectorSection>

      <InspectorSection className="flex min-w-0 flex-col items-center">
        <SliderField
          label={t("edgeStrength")}
          value={edge.type}
          min={1}
          max={5}
          onChange={(type) => updateEdge(edge.id, type as GraphEdge["type"])}
        />
        <div className="relative mx-auto my-2 flex min-h-5 w-30 items-center justify-center opacity-80">
          <EdgeVisualizer edgeType={edge.type} />
        </div>
        <p className="text-text-muted text-app-xs mt-1 w-full text-center leading-relaxed italic">
          {t(`edgeTypeDescriptions.${STRENGTH_KEYS[edge.type]}`)}
        </p>
        <InspectorFooter>
          <ConfirmableButton
            fullWidth
            confirmLabel={actionsT("confirmDelete")}
            icon={<Trash2 size={12} />}
            onConfirm={() => deleteEdge(edge.id)}
          >
            {actionsT("delete")}
          </ConfirmableButton>
        </InspectorFooter>
      </InspectorSection>
    </InspectorGrid>
  )
}
