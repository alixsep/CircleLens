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
  NODE_METRIC_RANGE,
  NODE_NOTE_LENGTH,
} from "@/lib/graph/structure"
import { useGraphStore } from "@/store/use-graph-store"
import { useWorkspaceStore } from "@/store/use-workspace-store"

import { ConnectionCard } from "./connection-card"
import { InspectorFooter, InspectorGrid, InspectorSection, SectionLabel } from "./inspector-shell"

import type { GraphRuntimeNode } from "@/lib/graph/structure"

const METRICS = [
  { metric: "W", label: "attributes.wealth" },
  { metric: "R", label: "attributes.socialRomantic" },
  { metric: "S", label: "attributes.status" },
] as const

export function NodeEditor({ node }: { node: GraphRuntimeNode }) {
  const actionsT = useTranslations("Actions")
  const t = useTranslations("Graph")
  const nodes = useGraphStore((state) => state.nodes)
  const edges = useGraphStore((state) => state.edges)
  const connectingMode = useGraphStore((state) => state.connectingMode)
  const updateNode = useGraphStore((state) => state.updateNode)
  const deleteNode = useGraphStore((state) => state.deleteNode)
  const setConnectingMode = useGraphStore((state) => state.setConnectingMode)
  const openView = useWorkspaceStore((state) => state.openView)
  const focusOn = useFocusOn()
  const isMe = node.id === ME_NODE_ID
  const connections = edges
    .flatMap((edge) => {
      const targetId = getOppositeNodeId(edge, node.id)
      return targetId ? [{ edge, target: nodes.find(({ id }) => id === targetId) }] : []
    })
    .sort(
      (a, b) =>
        b.edge.type - a.edge.type || (a.target?.label ?? "").localeCompare(b.target?.label ?? ""),
    )

  return (
    <InspectorGrid className="@inspector:h-62 @inspector:grid-cols-3">
      <InspectorSection className="flex min-h-0 flex-col">
        <SectionLabel>{t("nodeName")}</SectionLabel>
        <TextInput
          type="text"
          className="w-full"
          value={node.label}
          placeholder={t("nodeName")}
          spellCheck="false"
          onChange={(event) => updateNode(node.id, { label: event.target.value })}
        />
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <Button icon={<History size={12} />} onClick={() => openView("history")}>
            {actionsT("history")}
          </Button>
          <Button
            className="disabled:text-text-muted disabled:hover:bg-shade-2 disabled:cursor-default"
            icon={<Crosshair size={12} />}
            disabled={isMe}
            onClick={() => focusOn(node)}
          >
            {actionsT("focus")}
          </Button>
        </div>
        {!isMe && (
          <>
            <SectionLabel htmlFor="person-note" className="mt-3">
              {t("notes")}
            </SectionLabel>
            <TextArea
              id="person-note"
              className="@inspector:min-h-0 min-h-20 w-full flex-1"
              value={node.note ?? ""}
              maxLength={NODE_NOTE_LENGTH}
              placeholder={t("notesPlaceholder")}
              onChange={(event) => updateNode(node.id, { note: event.target.value || undefined })}
            />
            <InspectorFooter>
              <ConfirmableButton
                fullWidth
                confirmLabel={actionsT("confirmDelete")}
                icon={<Trash2 size={12} />}
                onConfirm={() => deleteNode(node.id)}
              >
                {actionsT("deleteNode")}
              </ConfirmableButton>
            </InspectorFooter>
          </>
        )}
      </InspectorSection>

      <InspectorSection className="min-h-0">
        <SectionLabel className="mb-2">{t("currentEstimates")}</SectionLabel>
        {METRICS.map(({ metric, label }) => (
          <SliderField
            key={metric}
            label={t(label)}
            value={node[metric]}
            min={NODE_METRIC_RANGE.min}
            max={NODE_METRIC_RANGE.max}
            color={ATTRIBUTE_COLORS[metric]}
            onChange={(value) => updateNode(node.id, { [metric]: value })}
          />
        ))}
      </InspectorSection>

      <InspectorSection className="@inspector:min-h-0 flex min-h-48 flex-col">
        <SectionLabel className="mb-2">{t("connections")}</SectionLabel>
        <div className="mb-2 grid min-h-0 min-w-0 flex-1 scrollbar-thin grid-cols-2 content-start gap-1.5 overflow-y-auto pb-1">
          {connections.length === 0 ? (
            <div className="bg-shade-2 text-text-muted flex min-h-24 w-full items-center justify-center rounded-xl p-3 text-center italic">
              {t("noOutgoingConnections")}
            </div>
          ) : (
            connections.map(({ edge, target }) => (
              <ConnectionCard key={edge.id} edge={edge} target={target} />
            ))
          )}
        </div>
        <Button
          active={connectingMode}
          fullWidth
          icon={connectingMode ? undefined : <Plus size={12} />}
          onClick={() => setConnectingMode(!connectingMode)}
        >
          {actionsT(connectingMode ? "selectTarget" : "addConnection")}
        </Button>
      </InspectorSection>
    </InspectorGrid>
  )
}
