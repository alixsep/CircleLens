import { useTranslations } from "next-intl"

import { Trash2 } from "lucide-react"

import { ConfirmableButton } from "@/components/ui/confirmable-button"
import { SliderField } from "@/components/ui/slider-field"
import { LEVERAGE_RANGE } from "@/lib/graph/structure"

import { EdgeVisualizer } from "./edge-visualizer"
import { InspectorFooter, InspectorGrid, InspectorSection } from "./inspector-shell"

import type { GraphEdge } from "@/lib/graph/structure"
import type { GraphState } from "@/store/use-graph-store"
import type { FC } from "react"

type EdgeEditorProps = {
  edge: GraphEdge
  store: GraphState
}

/** Resolves localized explanatory copy for a relationship strength. */
function getEdgeDescription(
  t: ReturnType<typeof useTranslations<"Graph">>,
  type: GraphEdge["type"],
) {
  switch (type) {
    case 1:
      return t("edgeTypeDescriptions.sparselyDashedAcquaintance")
    case 2:
      return t("edgeTypeDescriptions.dashedWeakTie")
    case 3:
      return t("edgeTypeDescriptions.solidStandardTie")
    case 4:
      return t("edgeTypeDescriptions.solidMediumStrongTie")
    case 5:
      return t("edgeTypeDescriptions.solidThickInnerCircle")
  }
}

/** Resolves a sentence describing one directed leverage value. */
function getLeverageDescription(
  t: ReturnType<typeof useTranslations<"Graph">>,
  value: number,
  source: string,
  target: string,
) {
  const values = { source, target }

  switch (value) {
    case -2:
      return t("leverageDescriptions.veryNegative", values)
    case -1:
      return t("leverageDescriptions.negative", values)
    case 0:
      return t("leverageDescriptions.neutral", values)
    case 1:
      return t("leverageDescriptions.positive", values)
    case 2:
      return t("leverageDescriptions.veryPositive", values)
    default:
      return t("leverageDescriptions.neutral", values)
  }
}

/** Selection inspector for changing edge strength or deleting the connection. */
export const EdgeEditor: FC<EdgeEditorProps> = ({ edge, store }) => {
  const actionsT = useTranslations("Actions")
  const graphT = useTranslations("Graph")
  const sourceLabel =
    store.nodes.find((node) => node.id === edge.source)?.label ?? graphT("unknownNode")
  const targetLabel =
    store.nodes.find((node) => node.id === edge.target)?.label ?? graphT("unknownNode")
  return (
    <InspectorGrid className="@inspector:h-62 @inspector:grid-cols-2">
      <InspectorSection className="flex flex-col justify-center gap-3">
        <div className="flex min-w-0 flex-col items-center">
          <SliderField
            label={graphT("leverageDirectionLabel", {
              source: sourceLabel,
              target: targetLabel,
            })}
            value={edge.leverage.sourceToTarget}
            min={LEVERAGE_RANGE.min}
            max={LEVERAGE_RANGE.max}
            onChange={(value) => store.updateEdgeLeverage(edge.id, "sourceToTarget", value)}
          />
          <p className="text-text-muted text-app-sm w-full pt-2 text-center leading-relaxed italic">
            {getLeverageDescription(graphT, edge.leverage.sourceToTarget, sourceLabel, targetLabel)}
          </p>
        </div>
        <div className="flex min-w-0 flex-col items-center">
          <SliderField
            label={graphT("leverageDirectionLabel", {
              source: targetLabel,
              target: sourceLabel,
            })}
            value={edge.leverage.targetToSource}
            min={LEVERAGE_RANGE.min}
            max={LEVERAGE_RANGE.max}
            onChange={(value) => store.updateEdgeLeverage(edge.id, "targetToSource", value)}
          />
          <p className="text-text-muted text-app-sm w-full pt-2 text-center leading-relaxed italic">
            {getLeverageDescription(graphT, edge.leverage.targetToSource, targetLabel, sourceLabel)}
          </p>
        </div>
      </InspectorSection>

      <InspectorSection className="flex min-w-0 flex-col items-center">
        <SliderField
          label={graphT("edgeStrength")}
          value={edge.type}
          min={1}
          max={5}
          onChange={(v) => store.updateEdge(edge.id, v as GraphEdge["type"])}
        />
        <div className="relative mx-auto my-2 flex min-h-5 w-30 items-center justify-center opacity-80">
          <EdgeVisualizer edgeType={edge.type} />
        </div>
        <div className="text-text-muted text-app-xs mt-1 w-full text-center leading-relaxed italic">
          {getEdgeDescription(graphT, edge.type)}
        </div>
        <InspectorFooter>
          <ConfirmableButton
            fullWidth
            confirmLabel={actionsT("confirmDelete")}
            icon={<Trash2 size={12} />}
            onConfirm={() => store.deleteEdge(edge.id)}
          >
            <span>{actionsT("delete")}</span>
          </ConfirmableButton>
        </InspectorFooter>
      </InspectorSection>
    </InspectorGrid>
  )
}
