import { useTranslations } from "next-intl"

import { Plus } from "lucide-react"

import { PERSON_NAME_ID } from "@/components/graph/use-add-person"
import { TagField } from "@/components/tags/tag-field"
import { Button } from "@/components/ui/button"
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

import { ConnectionCard } from "./connection-card"
import { ContactDetails } from "./contact-details"
import { InspectorGrid, InspectorSection, SectionLabel } from "./inspector-shell"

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
  const tagPerson = useGraphStore((state) => state.tagPerson)
  const setConnectingMode = useGraphStore((state) => state.setConnectingMode)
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
        <SectionLabel htmlFor={PERSON_NAME_ID}>{t("name")}</SectionLabel>
        <div className="flex gap-1.5">
          <TextInput
            id={PERSON_NAME_ID}
            type="text"
            className="w-full min-w-0"
            value={node.label}
            placeholder={t("name")}
            spellCheck="false"
            onChange={(event) => updateNode(node.id, { label: event.target.value })}
          />
          {!isMe && <ContactDetails node={node} />}
        </div>
        {!isMe && (
          <>
            <TagField
              className="mt-2"
              selected={node.tags ?? []}
              onChange={(tagIds) => tagPerson(node.id, tagIds)}
            />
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
