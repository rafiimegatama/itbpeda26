"use client";

import "@xyflow/react/dist/style.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toPng } from "html-to-image";
import { PDFDocument } from "pdf-lib";
import {
  ReactFlow, ReactFlowProvider, Background, Controls, MiniMap,
  useNodesState, useReactFlow, type Node, type Edge, type NodeMouseHandler,
} from "@xyflow/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/workspace/fields";
import { runAction } from "@/components/workspace/runner";
import { MapNode, type MapNodeType } from "@/components/architecture/map-node";
import { archEdgeTypes, EdgeMarkers } from "@/components/architecture/map-edges";
import { NodeDetailPanel, type ScopeNode, type ScopeRel, type ScopeRaid } from "@/components/architecture/node-detail-panel";
import { ImportDialog } from "@/components/architecture/import-dialog";
import { exportCsvAction } from "@/app/actions/architecture";
import { computeLayout, visibleIds, hiddenCount, ROOT_ID, type LayoutNode } from "@/components/architecture/layout";
import { needsAction, subtreeIds, jakartaToday, impactDownstream } from "@/lib/domain/architecture";
import { createNodeAction, reparentNodeAction, moveNodeAction } from "@/app/actions/architecture";

const nodeTypes = { arch: MapNode };

export type MapFilter = { criticality: string; status: string }; // status "" | enum | "__OPEN__"
type GlobalNode = { id: string; label: string; projectCode: string };
type RelPair = { sourceNodeId: string; targetNodeId: string };

export type Scope = {
  project: { id: string; code: string; name: string };
  nodes: ScopeNode[];
  relationships: ScopeRel[];
  raid: ScopeRaid[];
  stakeholders: { id: string; name: string }[];
};
type UndoOp = { type: "reparent"; id: string; prevParentId: string | null } | { type: "move"; id: string; x: number; y: number; pinned: boolean };

function matchesFilter(n: ScopeNode, f?: MapFilter): boolean {
  if (!f) return true;
  if (f.criticality && n.criticality !== f.criticality) return false;
  if (f.status === "__OPEN__") return n.status !== "DONE";
  if (f.status && n.status !== f.status) return false;
  return true;
}

/** Light/dark tracker so the React Flow canvas and minimap follow the app theme. */
function useThemeMode(): "light" | "dark" {
  const [mode, setMode] = useState<"light" | "dark">("dark");
  useEffect(() => {
    const read = () => setMode(document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark");
    read();
    const obs = new MutationObserver(read);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);
  return mode;
}

function Engine({ scope, filter, allRelationships = [], globalIndex = [] }: { scope: Scope; filter?: MapFilter; allRelationships?: RelPair[]; globalIndex?: GlobalNode[] }) {
  const router = useRouter();
  const { getIntersectingNodes, fitView, zoomIn, zoomOut } = useReactFlow();
  const theme = useThemeMode();
  const [mode, setMode] = useState<"tree" | "radial">("radial");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [showDeps, setShowDeps] = useState(true);
  const [rootName, setRootName] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [undoOp, setUndoOp] = useState<UndoOp | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [impact, setImpact] = useState<{ nodeId: string; inScope: Set<string>; outScope: GlobalNode[] } | null>(null);
  const today = jakartaToday();

  const scopeIds = useMemo(() => new Set(scope.nodes.map((n) => n.id)), [scope.nodes]);
  const computeImpact = useCallback((nodeId: string) => {
    const ids = impactDownstream(nodeId, allRelationships);
    const inScope = new Set(ids.filter((i) => scopeIds.has(i)));
    const outScope = globalIndex.filter((g) => ids.includes(g.id) && !scopeIds.has(g.id));
    setImpact({ nodeId, inScope, outScope });
  }, [allRelationships, scopeIds, globalIndex]);
  const clearImpact = useCallback(() => setImpact(null), []);

  const flowRef = useRef<HTMLDivElement>(null);

  // --- derived tree structure (depth, children, ancestors) ------------------
  const struct = useMemo(() => {
    const parentOf = new Map<string, string | null>();
    const childrenOf = new Map<string, number>();
    for (const n of scope.nodes) {
      parentOf.set(n.id, n.parentId);
      if (n.parentId) childrenOf.set(n.parentId, (childrenOf.get(n.parentId) ?? 0) + 1);
    }
    const depthOf = (id: string): number => {
      let d = 1;
      let cur = parentOf.get(id) ?? null;
      const guard = new Set<string>();
      while (cur && !guard.has(cur)) { guard.add(cur); d += 1; cur = parentOf.get(cur) ?? null; }
      return d;
    };
    const ancestors = (id: string): string[] => {
      const out: string[] = [];
      let cur = parentOf.get(id) ?? null;
      const guard = new Set<string>();
      while (cur && !guard.has(cur)) { guard.add(cur); out.push(cur); cur = parentOf.get(cur) ?? null; }
      return out;
    };
    return { parentOf, childrenOf, depthOf, ancestors };
  }, [scope.nodes]);

  // --- focus set (hover): node, its ancestors→root, and dependency neighbours.
  const focusSet = useMemo(() => {
    if (!hoverId) return null;
    const set = new Set<string>([hoverId, ROOT_ID, ...struct.ancestors(hoverId)]);
    for (const r of scope.relationships) {
      if (r.sourceNodeId === hoverId) set.add(r.targetNodeId);
      if (r.targetNodeId === hoverId) set.add(r.sourceNodeId);
    }
    return set;
  }, [hoverId, struct, scope.relationships]);

  const dl = (url: string, filename: string) => {
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
  };

  const exportCsv = () => {
    exportCsvAction(scope.project.code).then((res) => {
      if (!res.ok) { setToast(res.error); return; }
      const { csv, filename } = res.data!;
      const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
      dl(url, filename); URL.revokeObjectURL(url);
    });
  };

  const exportPng = async () => {
    if (!flowRef.current) return;
    try {
      const dataUrl = await toPng(flowRef.current, { backgroundColor: theme === "light" ? "#ffffff" : "#0B0F17", pixelRatio: 2, filter: (el) => !(el instanceof HTMLElement && el.classList?.contains("react-flow__minimap")) });
      dl(dataUrl, `Map-${scope.project.code}.png`);
    } catch { setToast("PNG export failed."); }
  };

  const exportPdf = async () => {
    if (!flowRef.current) return;
    try {
      const dataUrl = await toPng(flowRef.current, { backgroundColor: "#ffffff", pixelRatio: 2, filter: (el) => !(el instanceof HTMLElement && el.classList?.contains("react-flow__minimap")) });
      const png = await (await fetch(dataUrl)).arrayBuffer();
      const pdf = await PDFDocument.create();
      const img = await pdf.embedPng(png);
      const page = pdf.addPage([842, 595]); // A4 landscape
      const scale = Math.min((842 - 48) / img.width, (595 - 48) / img.height);
      page.drawImage(img, { x: (842 - img.width * scale) / 2, y: (595 - img.height * scale) / 2, width: img.width * scale, height: img.height * scale });
      const bytes = await pdf.save();
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }));
      dl(url, `Map-${scope.project.code}.pdf`); URL.revokeObjectURL(url);
    } catch { setToast("PDF export failed."); }
  };

  const layoutNodes: LayoutNode[] = useMemo(
    () => scope.nodes.map((n) => ({ id: n.id, parentId: n.parentId, isPinned: n.isPinned, positionX: n.positionX, positionY: n.positionY })),
    [scope.nodes],
  );

  const toggleCollapse = useCallback((id: string) => {
    setCollapsed((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
  }, []);

  const buildNodes = useCallback((): MapNodeType[] => {
    const pos = computeLayout(layoutNodes, mode, collapsed);
    const vis = visibleIds(layoutNodes, collapsed);
    const out: MapNodeType[] = [];
    const rootPos = pos.get(ROOT_ID) ?? { x: 0, y: 0 };
    out.push({ id: ROOT_ID, type: "arch", position: rootPos, data: { label: scope.project.name, criticality: null, status: null, confidence: "CONFIRMED", isRoot: true }, draggable: false, selectable: false });
    for (const n of scope.nodes) {
      if (!vis.has(n.id)) continue;
      const p = pos.get(n.id) ?? { x: 0, y: 0 };
      const hasChildren = (struct.childrenOf.get(n.id) ?? 0) > 0;
      const hc = collapsed.has(n.id) ? hiddenCount(n.id, layoutNodes) : 0;
      const dimmed = !matchesFilter(n, filter) || (impact != null && n.id !== impact.nodeId && !impact.inScope.has(n.id));
      const focusDimmed = focusSet != null && !focusSet.has(n.id);
      out.push({
        id: n.id, type: "arch", position: p,
        data: {
          label: n.label, criticality: n.criticality, status: n.status, confidence: n.dataConfidence,
          ownerName: n.ownerName, needsAction: needsAction(n as never, today),
          hasChildren, collapsed: collapsed.has(n.id), hiddenCount: hc, dimmed, focusDimmed, onToggle: toggleCollapse,
        },
        selected: n.id === selectedId,
      });
    }
    return out;
  }, [layoutNodes, mode, collapsed, scope.nodes, scope.project.name, selectedId, today, toggleCollapse, filter, impact, focusSet, struct]);

  const [rfNodes, setRfNodes, onNodesChange] = useNodesState<MapNodeType>(buildNodes());

  // Re-sync when data / layout / collapse / highlight change.
  const syncKey = JSON.stringify(layoutNodes) + mode + [...collapsed].sort().join() + selectedId + JSON.stringify(filter) + (impact?.nodeId ?? "") + (hoverId ?? "");
  useEffect(() => { setRfNodes(buildNodes()); }, [syncKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const edges: Edge[] = useMemo(() => {
    const vis = visibleIds(layoutNodes, collapsed);
    const e: Edge[] = [];
    for (const n of scope.nodes) {
      if (!vis.has(n.id)) continue;
      const src = n.parentId && vis.has(n.parentId) ? n.parentId : ROOT_ID;
      e.push({ id: `p-${n.id}`, source: src, target: n.id, type: "arch", data: { kind: "hier", mode, depth: struct.depthOf(n.id) } });
    }
    if (showDeps) {
      for (const r of scope.relationships) {
        if (vis.has(r.sourceNodeId) && vis.has(r.targetNodeId)) {
          const active = hoverId === r.sourceNodeId || hoverId === r.targetNodeId || selectedId === r.sourceNodeId || selectedId === r.targetNodeId;
          e.push({ id: `d-${r.id}`, source: r.sourceNodeId, target: r.targetNodeId, type: "arch", data: { kind: "dep", active }, label: r.label ?? undefined });
        }
      }
    }
    return e;
  }, [layoutNodes, collapsed, scope.nodes, scope.relationships, mode, struct, showDeps, hoverId, selectedId]);

  const run = (call: (c: boolean) => ReturnType<typeof moveNodeAction>, after?: () => void) => {
    runAction(call, () => { router.refresh(); after?.(); }).then((err) => { if (err) setToast(err); });
  };

  const onNodeClick: NodeMouseHandler = (_e, node) => { if (node.id !== ROOT_ID) setSelectedId(node.id); };
  const onNodeEnter: NodeMouseHandler = (_e, node) => { if (node.id !== ROOT_ID) setHoverId(node.id); };
  const onNodeLeave: NodeMouseHandler = () => setHoverId(null);

  const onNodeDragStop = useCallback((_e: MouseEvent | TouchEvent, node: Node) => {
    if (node.id === ROOT_ID) return;
    const inter = getIntersectingNodes(node).filter((n) => n.id !== node.id);
    const descendants = new Set(subtreeIds(node.id, layoutNodes.map((n) => ({ id: n.id, parentId: n.parentId }))));
    const scopeNode = scope.nodes.find((n) => n.id === node.id)!;
    const target = inter.find((t) => t.id === ROOT_ID || (!descendants.has(t.id)));
    if (target) {
      const newParentId = target.id === ROOT_ID ? null : target.id;
      if (newParentId === scopeNode.parentId) { setRfNodes(buildNodes()); return; }
      setUndoOp({ type: "reparent", id: node.id, prevParentId: scopeNode.parentId });
      run((_c) => reparentNodeAction(node.id, newParentId, { expectedUpdatedAt: scopeNode.updatedAt }), () => setToast("Reparented. Press Undo to revert."));
    } else {
      setUndoOp({ type: "move", id: node.id, x: scopeNode.positionX, y: scopeNode.positionY, pinned: scopeNode.isPinned });
      run((_c) => moveNodeAction(node.id, { positionX: node.position.x, positionY: node.position.y, isPinned: true }));
    }
  }, [getIntersectingNodes, layoutNodes, scope.nodes, buildNodes]); // eslint-disable-line react-hooks/exhaustive-deps

  const doUndo = useCallback(() => {
    if (!undoOp) return;
    const op = undoOp; setUndoOp(null);
    if (op.type === "reparent") run((_c) => reparentNodeAction(op.id, op.prevParentId, {}));
    else run((_c) => moveNodeAction(op.id, { positionX: op.x, positionY: op.y, isPinned: op.pinned }));
  }, [undoOp]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.matches?.("input,textarea,select")) return;
      if (e.key === "Escape") setSelectedId(null);
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); doUndo(); }
      else if (e.key.toLowerCase() === "f") { e.preventDefault(); fitView({ duration: 300 }); }
      else if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomIn(); }
      else if (e.key === "-") { e.preventDefault(); zoomOut(); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [doUndo, fitView, zoomIn, zoomOut]);

  const addRoot = () => {
    const name = rootName.trim(); if (!name) return;
    runAction(() => createNodeAction({ projectId: scope.project.id, parentId: null, label: name }), () => router.refresh()).then((err) => { if (err) setToast(err); });
    setRootName("");
  };

  const selected = selectedId ? scope.nodes.find((n) => n.id === selectedId) ?? null : null;

  return (
    <div className="flex flex-col">
      {/* Toolbar — floats ABOVE the canvas (never overlaps nodes). */}
      <div className="flex flex-wrap items-center gap-2 rounded-t-lg border border-[var(--border)] bg-[var(--surface)] p-2">
        <div className="inline-flex overflow-hidden rounded-lg border border-[var(--border)]">
          <button onClick={() => setMode("radial")} className={`px-2.5 py-1 text-xs ${mode === "radial" ? "bg-[var(--accent)] text-[var(--surface)]" : "text-muted hover:text-cloud-white"}`}>Radial</button>
          <button onClick={() => setMode("tree")} className={`px-2.5 py-1 text-xs ${mode === "tree" ? "bg-[var(--accent)] text-[var(--surface)]" : "text-muted hover:text-cloud-white"}`}>Tree</button>
        </div>
        <Button variant="outline" size="sm" onClick={() => fitView({ duration: 300 })} title="Fit to screen (F)">Fit</Button>
        <Button variant="outline" size="sm" onClick={doUndo} disabled={!undoOp}>Undo</Button>
        <label className="flex items-center gap-1 text-xs text-muted">
          <input type="checkbox" checked={showDeps} onChange={(e) => setShowDeps(e.target.checked)} /> Dependencies
        </label>
        <div className="flex items-center gap-1">
          <Input placeholder="New top-level node" value={rootName} onChange={(e) => setRootName(e.target.value)} className="h-8 w-40" />
          <Button size="sm" onClick={addRoot} disabled={!rootName.trim()}>Add</Button>
        </div>
        <div className="ml-auto flex items-center gap-1">
          <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>Import CSV</Button>
          <Button variant="outline" size="sm" onClick={exportCsv}>Export CSV</Button>
          <Button variant="outline" size="sm" onClick={exportPng}>PNG</Button>
          <Button variant="outline" size="sm" onClick={exportPdf}>PDF</Button>
        </div>
      </div>

      <div className="flex h-[calc(100vh-13rem)] flex-col rounded-b-lg border border-t-0 border-[var(--border)] md:flex-row">
        <div className="relative min-h-0 flex-1">
          {/* Legend overlay (non-interactive). */}
          <div className="pointer-events-none absolute left-3 top-3 z-10 max-w-[18rem] rounded-lg border border-[var(--border)] bg-[var(--surface)]/85 p-2 text-[11px] leading-relaxed text-muted backdrop-blur">
            <div className="flex flex-wrap gap-x-3 gap-y-0.5">
              <span><b style={{ color: "var(--crit-c)" }}>C</b> Critical</span>
              <span><b style={{ color: "var(--crit-h)" }}>H</b> High</span>
              <span><b style={{ color: "var(--crit-m)" }}>M</b> Moderate</span>
              <span><b style={{ color: "var(--crit-n)" }}>N</b> Non-critical</span>
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-0.5">
              <span style={{ color: "var(--st-done)" }}>✓ Done</span>
              <span style={{ color: "var(--st-run)" }}>▶ In progress</span>
              <span style={{ color: "var(--st-risk)" }}>! At risk</span>
              <span style={{ color: "var(--st-plan)" }}>○ Planned</span>
            </div>
            <div>— hierarchy · <span style={{ color: "var(--edge-dep)" }}>- - dependency</span></div>
          </div>

          {scope.nodes.length === 0 && (
            <div className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center">
              <p className="text-sm text-muted">No surrounding nodes yet. Add a top-level node to begin.</p>
            </div>
          )}

          <div ref={flowRef} className="h-full w-full">
            <EdgeMarkers />
            <ReactFlow
              nodes={rfNodes}
              edges={edges}
              nodeTypes={nodeTypes}
              edgeTypes={archEdgeTypes}
              onNodesChange={onNodesChange}
              onNodeClick={onNodeClick}
              onNodeMouseEnter={onNodeEnter}
              onNodeMouseLeave={onNodeLeave}
              onNodeDragStop={onNodeDragStop}
              onPaneClick={() => { setSelectedId(null); setHoverId(null); }}
              fitView
              minZoom={0.08}
              maxZoom={2.5}
              proOptions={{ hideAttribution: true }}
              colorMode={theme}
            >
              <Background color="var(--dot-grid)" gap={22} />
              {scope.nodes.length > 60 && <MiniMap pannable zoomable style={{ background: "var(--surface)" }} />}
              <Controls />
            </ReactFlow>
          </div>

          {toast && (
            <div className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-lg bg-[var(--foreground)] px-3 py-2 text-xs text-[var(--background)]">
              {toast} <button onClick={() => setToast(null)} className="ml-2 underline">dismiss</button>
            </div>
          )}
        </div>

        {importOpen && (
          <ImportDialog projectCode={scope.project.code} projectName={scope.project.name} onClose={() => setImportOpen(false)} />
        )}

        {selected && (
          <aside className="h-[45%] w-full shrink-0 border-t border-[var(--border)] bg-[var(--surface)] md:h-auto md:w-80 md:border-l md:border-t-0">
            <NodeDetailPanel
              node={selected}
              nodes={scope.nodes}
              relationships={scope.relationships}
              raid={scope.raid}
              stakeholders={scope.stakeholders}
              projectId={scope.project.id}
              onClose={() => setSelectedId(null)}
              onImpact={() => computeImpact(selected.id)}
              impactActive={impact?.nodeId === selected.id}
              impactCount={impact?.nodeId === selected.id ? impact.inScope.size + impact.outScope.length : 0}
              impactOutScope={impact?.nodeId === selected.id ? impact.outScope : []}
              onClearImpact={clearImpact}
            />
          </aside>
        )}
      </div>
    </div>
  );
}

export function ArchitectureMapEngine(props: { scope: Scope; filter?: MapFilter; allRelationships?: RelPair[]; globalIndex?: GlobalNode[] }) {
  return (
    <ReactFlowProvider>
      <Engine {...props} />
    </ReactFlowProvider>
  );
}
