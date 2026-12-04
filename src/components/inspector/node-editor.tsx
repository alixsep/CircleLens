import { useTranslations } from "next-intl"

import { Crosshair, History, Plus, Trash2 } from "lucide-react"

import { useFocusOn } from "@/components/focus/use-focus"
import { Button } from "@/components/ui/button"
import { ConfirmableButton } from "@/components/ui/confirmable-button"
import { SliderField } from "@/components/ui/slider-field"
import { TextArea, TextInput } from "@/components/ui/text-input"
import { ATTRIBUTE_COLORS } from "@/lib/graph/canvas/config"
import {
  getOppositeNodeId,
  ME_NODE_ID,
  NODE_METRIC_RANGES,
  NODE_NOTE_LENGTH,
} from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import { ConnectionCard } from "./connection-card"
import { InspectorFooter, InspectorGrid, InspectorSection } from "./inspector-shell"

import type { GraphEdge, GraphRuntimeNode } from "@/lib/graph/structure"
import type { GraphState } from "@/store/use-graph-store"
import type { FC } from "react"

type NodeEditorProps = {
  node: GraphRuntimeNode
  store: GraphState
}

/** Selection inspector for a person's name, notes, estimates, and connections. */
export const NodeEditor: FC<NodeEditorProps> = ({ node, store }) => {
  const actionsT = useTranslations("Actions")
  const graphT = useTranslations("Graph")
  const connectingMode = useGraphStore((state) => state.connectingMode)
  const openHistory = useWorkspaceStore((state) => state.openHistory)
  const focusOn = useFocusOn()
  const getConnectionTarget = (edge: GraphEdge) => {
    const targetId = getOppositeNodeId(edge, node.id)

    return store.nodes.find((candidate: GraphRuntimeNode) => candidate.id === targetId)
  }
  const connectedEdges = store.edges
    .filter((edge: GraphEdge) => getOppositeNodeId(edge, node.id) !== null)
    .sort((a: GraphEdge, b: GraphEdge) => {
      const strengthOrder = b.type - a.type
      if (strengthOrder !== 0) return strengthOrder

      const aLabel = getConnectionTarget(a)?.label ?? ""
      const bLabel = getConnectionTarget(b)?.label ?? ""

      return aLabel.localeCompare(bLabel)
    })

  return (
    <InspectorGrid className="@inspector:h-62 @inspector:grid-cols-3">
      <InspectorSection className="flex min-h-0 flex-col">
        <div className="text-text-muted text-app-sm tracking-control mb-1 uppercase">
          <span>{graphT("nodeName")}</span>
        </div>
        <TextInput
          type="text"
          className="w-full"
          value={node.label}
          onChange={(e) => store.updateNode(node.id, { label: e.target.value })}
          placeholder={graphT("nodeName")}
          spellCheck="false"
        />
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <Button icon={<History size={12} />} onClick={openHistory}>
            {actionsT("history")}
          </Button>
          <Button
            className="disabled:text-text-muted disabled:hover:bg-shade-2 disabled:cursor-default"
            icon={<Crosshair size={12} />}
            disabled={node.id === ME_NODE_ID}
            onClick={() => focusOn(node)}
          >
            {actionsT("focus")}
          </Button>
        </div>
        {node.id !== ME_NODE_ID && (
          <>
            <label
              htmlFor="person-note"
              className="text-text-muted text-app-sm tracking-control mt-3 mb-1 uppercase"
            >
              {graphT("notes")}
            </label>
            <TextArea
              id="person-note"
              className="@inspector:min-h-0 min-h-20 w-full flex-1"
              value={node.note ?? ""}
              maxLength={NODE_NOTE_LENGTH}
              placeholder={graphT("notesPlaceholder")}
              onChange={(event) =>
                store.updateNode(node.id, { note: event.target.value || undefined })
              }
            />
            <InspectorFooter>
              <ConfirmableButton
                fullWidth
                confirmLabel={actionsT("confirmDelete")}
                icon={<Trash2 size={12} />}
                onConfirm={() => store.deleteNode(node.id)}
              >
                <span>{actionsT("deleteNode")}</span>
              </ConfirmableButton>
            </InspectorFooter>
          </>
        )}
      </InspectorSection>

      <InspectorSection className="min-h-0">
        <div className="text-text-muted text-app-sm tracking-control mb-2 uppercase">
          {graphT("currentEstimates")}
        </div>
        <SliderField
          label={graphT("attributes.wealth")}
          sliderId="slider-W"
          value={node.W}
          min={NODE_METRIC_RANGES.W.min}
          max={NODE_METRIC_RANGES.W.max}
          color={ATTRIBUTE_COLORS.W}
          onChange={(v) => store.updateNode(node.id, { W: v })}
        />
        <SliderField
          label={graphT("attributes.socialRomantic")}
          sliderId="slider-R"
          value={node.R}
          min={NODE_METRIC_RANGES.R.min}
          max={NODE_METRIC_RANGES.R.max}
          color={ATTRIBUTE_COLORS.R}
          onChange={(v) => store.updateNode(node.id, { R: v })}
        />
        <SliderField
          label={graphT("attributes.status")}
          sliderId="slider-S"
          value={node.S}
          min={NODE_METRIC_RANGES.S.min}
          max={NODE_METRIC_RANGES.S.max}
          color={ATTRIBUTE_COLORS.S}
          onChange={(v) => store.updateNode(node.id, { S: v })}
        />
      </InspectorSection>

      <InspectorSection className="@inspector:min-h-0 flex min-h-48 flex-col">
        <div className="text-text-muted text-app-sm tracking-control mb-2 uppercase">
          {graphT("connections")}
        </div>
        <div className="mb-2 grid min-h-0 min-w-0 flex-1 scrollbar-thin grid-cols-2 content-start gap-1.5 overflow-y-auto pb-1">
          {connectedEdges.length === 0 ? (
            <div className="bg-shade-2 text-text-muted flex min-h-24 w-full items-center justify-center rounded-xl p-3 text-center italic">
              {graphT("noOutgoingConnections")}
            </div>
          ) : (
            connectedEdges.map((e: GraphEdge) => (
              <ConnectionCard key={e.id} edge={e} store={store} target={getConnectionTarget(e)} />
            ))
          )}
        </div>

        <Button
          active={connectingMode}
          fullWidth
          icon={connectingMode ? undefined : <Plus size={12} />}
          onClick={() => store.setConnectingMode(!connectingMode)}
        >
          {connectingMode ? (
            <span>{actionsT("selectTarget")}</span>
          ) : (
            <span>{actionsT("addConnection")}</span>
          )}
        </Button>
      </InspectorSection>
    </InspectorGrid>
  )
}
