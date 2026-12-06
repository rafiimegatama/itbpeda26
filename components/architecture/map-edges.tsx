"use client";

/**
 * Floating edges for the architecture map. Unlike React Flow's default
 * handle-anchored edges (which produce the stacked elbow "bus"), these compute
 * the anchor on each node's perimeter along the line to the other node, so
 * lines leave the card edge cleanly and never kink.
 *
 *  - hierarchy : neutral thin line — cubic bezier in tree mode, straight in
 *                radial mode; thinner the deeper it sits.
 *  - dependency: bowed dashed arc (purple), offset sideways so it never sits on
 *                top of the hierarchy line; small arrowhead; red when blocked.
 *  - association: thin dotted grey.
 */

import { BaseEdge, useInternalNode, type Edge, type EdgeProps } from "@xyflow/react";
import { NODE_W, NODE_H } from "@/components/architecture/layout";

export type ArchEdgeData = {
  kind: "hier" | "dep" | "assoc" | "blocked";
  mode?: "tree" | "radial";
  depth?: number;
  active?: boolean;
} & Record<string, unknown>;

export type ArchEdge = Edge<ArchEdgeData, "arch">;

type Box = { cx: number; cy: number; w: number; h: number };

function boxOf(node: ReturnType<typeof useInternalNode>): Box | null {
  if (!node) return null;
  const w = node.measured?.width ?? NODE_W;
  const h = node.measured?.height ?? NODE_H;
  const x = node.internals.positionAbsolute.x;
  const y = node.internals.positionAbsolute.y;
  return { cx: x + w / 2, cy: y + h / 2, w, h };
}

/** Point on box border along the ray toward (tx,ty). */
function anchor(b: Box, tx: number, ty: number): { x: number; y: number } {
  const dx = tx - b.cx;
  const dy = ty - b.cy;
  if (dx === 0 && dy === 0) return { x: b.cx, y: b.cy };
  const sx = dx !== 0 ? b.w / 2 / Math.abs(dx) : Infinity;
  const sy = dy !== 0 ? b.h / 2 / Math.abs(dy) : Infinity;
  const s = Math.min(sx, sy);
  return { x: b.cx + dx * s, y: b.cy + dy * s };
}

export function ArchEdgeComponent({ source, target, data, selected }: EdgeProps<ArchEdge>) {
  const sb = boxOf(useInternalNode(source));
  const tb = boxOf(useInternalNode(target));
  if (!sb || !tb) return null;

  const kind = data?.kind ?? "hier";
  const a = anchor(sb, tb.cx, tb.cy);
  const b = anchor(tb, sb.cx, sb.cy);

  if (kind === "hier" || kind === "assoc") {
    const depth = data?.depth ?? 1;
    const width = kind === "assoc" ? 1 : Math.max(0.8, 1.7 - depth * 0.22);
    const path =
      data?.mode === "tree"
        ? `M${a.x},${a.y} C${(a.x + b.x) / 2},${a.y} ${(a.x + b.x) / 2},${b.y} ${b.x},${b.y}`
        : `M${a.x},${a.y} L${b.x},${b.y}`;
    return (
      <BaseEdge
        path={path}
        style={{
          stroke: kind === "assoc" ? "var(--edge-assoc)" : "var(--edge-hier)",
          strokeWidth: width,
          strokeDasharray: kind === "assoc" ? "2 4" : undefined,
          opacity: 0.9,
        }}
      />
    );
  }

  // dependency / blocked — bowed arc, offset off the straight hierarchy line.
  const color = kind === "blocked" ? "var(--edge-blocked)" : "var(--edge-dep)";
  const on = Boolean(selected || data?.active);
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  let nx = -(b.y - a.y);
  let ny = b.x - a.x;
  const len = Math.hypot(nx, ny) || 1;
  nx /= len;
  ny /= len;
  const bow = 34 + len * 0.1;
  const qx = mx + nx * bow;
  const qy = my + ny * bow;
  const path = `M${a.x},${a.y} Q${qx},${qy} ${b.x},${b.y}`;
  return (
    <BaseEdge
      path={path}
      markerEnd={`url(#eda-arrow-${kind}${on ? "-on" : ""})`}
      style={{ stroke: color, strokeWidth: on ? 2.4 : 1.3, strokeDasharray: "6 5", opacity: on ? 1 : 0.6 }}
    />
  );
}

export const archEdgeTypes = { arch: ArchEdgeComponent };

/** SVG arrowhead markers (rendered once inside the flow). */
export function EdgeMarkers() {
  const marker = (id: string, color: string, size: number) => (
    <marker key={id} id={id} markerWidth={size} markerHeight={size} refX={size * 0.8} refY={size / 2} orient="auto" markerUnits="userSpaceOnUse">
      <path d={`M0,0 L${size},${size / 2} L0,${size} Z`} fill={color} />
    </marker>
  );
  return (
    <svg style={{ position: "absolute", width: 0, height: 0 }} aria-hidden>
      <defs>
        {marker("eda-arrow-dep", "var(--edge-dep)", 7)}
        {marker("eda-arrow-dep-on", "var(--edge-dep)", 9)}
        {marker("eda-arrow-blocked", "var(--edge-blocked)", 7)}
        {marker("eda-arrow-blocked-on", "var(--edge-blocked)", 9)}
      </defs>
    </svg>
  );
}
