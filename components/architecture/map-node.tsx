"use client";

import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { CRIT_LETTER, STATUS_GLYPH, STATUS_LABEL, CRIT_LABEL, CRIT_VAR, STATUS_VAR } from "@/lib/domain/architecture";
import { NODE_W, NODE_H, ROOT_W, ROOT_H } from "@/components/architecture/layout";

export type MapNodeData = {
  label: string;
  criticality: string | null;
  status: string | null;
  confidence: string;
  isRoot?: boolean;
  ownerName?: string | null;
  needsAction?: boolean;
  hasChildren?: boolean;
  collapsed?: boolean;
  hiddenCount?: number;
  dimmed?: boolean;
  focusDimmed?: boolean;
  showHandles?: boolean;
  onToggle?: (id: string) => void;
} & Record<string, unknown>;

const handleStyle = (show: boolean) =>
  show
    ? { width: 10, height: 10, background: "var(--accent)", border: "2px solid var(--surface)", opacity: 1 }
    : { opacity: 0, width: 1, height: 1 };

export type MapNodeType = Node<MapNodeData, "arch">;

export function MapNode({ id, data, selected }: NodeProps<MapNodeType>) {
  const d = data;

  if (d.isRoot) {
    return (
      <div
        style={{ width: ROOT_W, height: ROOT_H, background: "var(--accent)", color: "var(--surface)", borderColor: "var(--accent)" }}
        className="flex items-center justify-center rounded-xl border-2 px-4 text-center text-sm font-bold leading-tight"
      >
        <Handle type="source" position={Position.Right} style={handleStyle(Boolean(d.showHandles))} isConnectable={Boolean(d.showHandles)} />
        <Handle type="target" position={Position.Left} style={handleStyle(Boolean(d.showHandles))} isConnectable={Boolean(d.showHandles)} />
        <span className="line-clamp-2">{d.label}</span>
      </div>
    );
  }

  const critVar = d.criticality ? CRIT_VAR[d.criticality] : "var(--crit-n)";
  const statusVar = d.status ? STATUS_VAR[d.status] : "var(--muted)";
  const opacity = d.dimmed ? 0.2 : d.focusDimmed ? 0.28 : 1;
  const borderWidth = selected ? 3 : d.criticality === "CRITICAL" ? 2 : 1.25;

  return (
    <div
      style={{
        width: NODE_W,
        minHeight: NODE_H,
        borderColor: selected ? "var(--accent)" : critVar,
        borderWidth,
        background: `color-mix(in srgb, ${critVar} 9%, var(--surface))`,
        opacity,
      }}
      className="group flex items-center gap-2 rounded-xl border px-2 py-1.5 shadow-sm transition-opacity"
      aria-label={`${d.label}, ${d.criticality ? CRIT_LABEL[d.criticality] : "criticality not set"}, ${d.status ? STATUS_LABEL[d.status] : "status not set"}`}
      title={`${d.label}\n${d.criticality ? CRIT_LABEL[d.criticality] : "Criticality not set"} · ${d.status ? STATUS_LABEL[d.status] : "Status not set"}${d.ownerName ? ` · PIC: ${d.ownerName}` : ""}`}
    >
      <Handle type="target" position={Position.Left} style={handleStyle(Boolean(d.showHandles))} isConnectable={Boolean(d.showHandles)} />
      <Handle type="source" position={Position.Right} style={handleStyle(Boolean(d.showHandles))} isConnectable={Boolean(d.showHandles)} />

      <span
        className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-[11px] font-extrabold"
        style={{ background: critVar, color: "var(--surface)" }}
        title={d.criticality ? CRIT_LABEL[d.criticality] : "Criticality not set"}
      >
        {d.criticality ? CRIT_LETTER[d.criticality] : "–"}
      </span>

      <span className="line-clamp-2 flex-1 text-[12px] font-medium leading-tight text-[var(--foreground)]">{d.label}</span>

      {d.needsAction && <span className="shrink-0 text-[var(--crit-h)]" title="Needs action">▲</span>}

      <span
        className={`shrink-0 text-[13px] font-bold ${d.status === "AT_RISK" ? "eda-pulse" : ""}`}
        style={{ color: statusVar, animation: d.status === "AT_RISK" ? "eda-pulse 1.8s ease-in-out infinite" : undefined }}
        title={d.status ? STATUS_LABEL[d.status] : "Status not set"}
      >
        {d.status ? STATUS_GLYPH[d.status] : "·"}
      </span>

      {d.hasChildren && (
        <button
          onClick={(e) => { e.stopPropagation(); d.onToggle?.(id); }}
          className="flex shrink-0 items-center gap-0.5 rounded bg-[var(--background)] px-1 text-[10px] font-mono text-[var(--muted)] hover:text-[var(--foreground)]"
          title={d.collapsed ? "Expand branch" : "Collapse branch"}
          aria-label={d.collapsed ? "Expand branch" : "Collapse branch"}
        >
          <span style={{ display: "inline-block", transform: d.collapsed ? "rotate(-90deg)" : "none" }}>▾</span>
          {d.collapsed && d.hiddenCount ? d.hiddenCount : ""}
        </button>
      )}
    </div>
  );
}
