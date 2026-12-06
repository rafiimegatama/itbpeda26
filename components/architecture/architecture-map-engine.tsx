"use client";

import "@xyflow/react/dist/style.css";
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toPng } from "html-to-image";
import { buildMapPdf } from "@/components/architecture/map-pdf";
import {
  ReactFlow, ReactFlowProvider, Background, Controls, MiniMap,
  useNodesState, useReactFlow, type Node, type Edge, type NodeMouseHandler, type Connection, type EdgeMouseHandler,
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
import {
  createNodeAction, reparentNodeAction, moveNodeAction, deleteNodeAction, updateNodeAction,
  addRelationshipAction, updateRelationshipAction, removeRelationshipAction,
} from "@/app/actions/architecture";
import { CRITICALITY, NODE_STATUS, CRIT_LABEL, STATUS_LABEL, percentComplete } from "@/lib/domain/architecture";

const nodeTypes = { arch: MapNode };

function MenuBtn({ children, onClick, danger }: { children: ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={`block w-full rounded px-2 py-1 text-left hover:bg-[var(--background)] ${danger ? "text-danger" : "text-cloud-white"}`}>
      {children}
    </button>
  );
}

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
  const [connectKind, setConnectKind] = useState<"dep" | "assoc" | "hier" | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; id: string } | null>(null);
  const [menuArm, setMenuArm] = useState(false);
  const [selEdge, setSelEdge] = useState<string | null>(null);
  const [presenting, setPresenting] = useState(false);
  const outerRef = useRef<HTMLDivElement>(null);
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

  // Drop the UI chrome (minimap, zoom controls, panels) from any capture.
  const exportFilter = (el: Element) =>
    !(el instanceof HTMLElement && (el.classList?.contains("react-flow__minimap") || el.classList?.contains("react-flow__controls") || el.classList?.contains("react-flow__panel")));

  /** Capture the map (PNG data URL) in a forced-light, print-ready theme. */
  const captureLight = async (): Promise<string> => {
    const prev = document.documentElement.getAttribute("data-theme");
    document.documentElement.setAttribute("data-theme", "light");
    try {
      await fitView({ duration: 0 });
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 70)));
      return await toPng(flowRef.current!, { backgroundColor: "#ffffff", pixelRatio: 2, filter: exportFilter });
    } finally {
      if (prev) document.documentElement.setAttribute("data-theme", prev);
      else document.documentElement.removeAttribute("data-theme");
    }
  };

  const kpisForExport = () => {
    const like = scope.nodes.map((n) => ({ id: n.id, parentId: n.parentId, status: n.status, criticality: n.criticality, ownerStakeholderId: n.ownerStakeholderId, targetDate: n.targetDate }));
    return {
      total: like.length,
      criticalOpen: like.filter((n) => n.criticality === "CRITICAL" && n.status !== "DONE").length,
      atRisk: like.filter((n) => n.status === "AT_RISK").length,
      pctComplete: percentComplete(like as never),
      needsAction: like.filter((n) => needsAction(n as never, today)).length,
    };
  };

  const exportPng = async () => {
    if (!flowRef.current) return;
    try { dl(await captureLight(), `Map-${scope.project.code}.png`); }
    catch { setToast("PNG export failed."); }
  };

  const exportPdf = async () => {
    if (!flowRef.current) return;
    try {
      const png = await (await fetch(await captureLight())).arrayBuffer();
      const bytes = await buildMapPdf({ projectName: scope.project.name, projectCode: scope.project.code, date: today, png, kpis: kpisForExport() });
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }));
      dl(url, `EnterpriseDataMap-${scope.project.code}-${today}.pdf`); URL.revokeObjectURL(url);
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
    const showHandles = connectKind != null;
    out.push({ id: ROOT_ID, type: "arch", position: rootPos, data: { label: scope.project.name, criticality: null, status: null, confidence: "CONFIRMED", isRoot: true, showHandles }, draggable: false, selectable: false });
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
          hasChildren, collapsed: collapsed.has(n.id), hiddenCount: hc, dimmed, focusDimmed, showHandles, onToggle: toggleCollapse,
        },
        selected: n.id === selectedId,
      });
    }
    return out;
  }, [layoutNodes, mode, collapsed, scope.nodes, scope.project.name, selectedId, today, toggleCollapse, filter, impact, focusSet, struct, connectKind]);

  const [rfNodes, setRfNodes, onNodesChange] = useNodesState<MapNodeType>(buildNodes());

  // Re-sync when data / layout / collapse / highlight change.
  const syncKey = JSON.stringify(layoutNodes) + mode + [...collapsed].sort().join() + selectedId + JSON.stringify(filter) + (impact?.nodeId ?? "") + (hoverId ?? "") + (connectKind ?? "");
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
          const kind = r.state === "BLOCKED" || r.state === "BROKEN" ? "blocked" : r.type === "ASSOCIATION" ? "assoc" : "dep";
          e.push({ id: `d-${r.id}`, source: r.sourceNodeId, target: r.targetNodeId, type: "arch", data: { kind, active }, label: r.label ?? undefined });
        }
      }
    }
    return e;
  }, [layoutNodes, collapsed, scope.nodes, scope.relationships, mode, struct, showDeps, hoverId, selectedId]);

  const run = (call: (c: boolean) => ReturnType<typeof moveNodeAction>, after?: () => void) => {
    runAction(call, () => { router.refresh(); after?.(); }).then((err) => { if (err) setToast(err); });
  };

  /** Fire a server action that returns an ActionResult; refresh on success, toast on error. */
  const fire = (p: Promise<{ ok: boolean; error?: string }>, after?: () => void) => {
    p.then((res) => { if (!res.ok) setToast(res.error ?? "Action failed."); else { router.refresh(); after?.(); } });
  };

  const addNodeUnder = (parentId: string | null) => {
    createNodeAction({ projectId: scope.project.id, parentId, label: "New item" }).then((res) => {
      setMenu(null);
      if (!res.ok) { setToast(res.error); return; }
      router.refresh();
      setSelectedId(res.data!.id);
    });
  };

  const onConnect = useCallback((c: Connection) => {
    if (!connectKind || !c.source || !c.target || c.source === c.target) return;
    if (connectKind === "hier") {
      if (c.target === ROOT_ID) { setToast("Pick a child item as the target when linking hierarchy."); return; }
      const child = scope.nodes.find((n) => n.id === c.target);
      if (!child) return;
      fire(reparentNodeAction(c.target, c.source === ROOT_ID ? null : c.source, { expectedUpdatedAt: child.updatedAt }));
    } else {
      if (c.source === ROOT_ID || c.target === ROOT_ID) { setToast("A dependency links two items, not the root."); return; }
      fire(addRelationshipAction({ sourceNodeId: c.source, targetNodeId: c.target, type: connectKind === "assoc" ? "ASSOCIATION" : "DEPENDENCY" }));
    }
  }, [connectKind, scope.nodes]); // eslint-disable-line react-hooks/exhaustive-deps

  const onEdgeClick: EdgeMouseHandler = (_e, edge) => { if (edge.id.startsWith("d-")) { setSelEdge(edge.id.slice(2)); setMenu(null); setSelectedId(null); } };

  const onNodeContext = useCallback((e: ReactMouseEvent, node: Node) => {
    e.preventDefault();
    if (node.id === ROOT_ID) return;
    setMenuArm(false);
    setMenu({ x: e.clientX, y: e.clientY, id: node.id });
  }, []);

  const expandAll = () => setCollapsed(new Set());
  const collapseAll = () => setCollapsed(new Set(scope.nodes.filter((n) => (struct.childrenOf.get(n.id) ?? 0) > 0).map((n) => n.id)));

  const togglePresent = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else outerRef.current?.requestFullscreen?.().catch(() => setToast("Fullscreen not available here."));
  };
  useEffect(() => {
    const onFs = () => { setPresenting(Boolean(document.fullscreenElement)); fitView({ duration: 200 }); };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, [fitView]);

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
  const menuNode = menu ? scope.nodes.find((n) => n.id === menu.id) ?? null : null;
  const edgeRel = selEdge ? scope.relationships.find((r) => r.id === selEdge) ?? null : null;
  const nameOf = (id: string) => scope.nodes.find((n) => n.id === id)?.label ?? "(other project)";

  const quickCrit = (c: string) => { if (!menuNode) return; fire(updateNodeAction(menuNode.id, { criticality: c }, { reason: "map quick edit", expectedUpdatedAt: menuNode.updatedAt }), () => setMenu(null)); };
  const quickStatus = (s: string) => { if (!menuNode) return; fire(updateNodeAction(menuNode.id, { status: s }, { expectedUpdatedAt: menuNode.updatedAt }), () => setMenu(null)); };

  return (
    <div ref={outerRef} className="flex flex-col bg-[var(--background)]">
      {/* Toolbar — floats ABOVE the canvas (never overlaps nodes). Hidden while presenting. */}
      <div className={`flex-wrap items-center gap-2 rounded-t-lg border border-[var(--border)] bg-[var(--surface)] p-2 ${presenting ? "hidden" : "flex"}`}>
        <div className="inline-flex overflow-hidden rounded-lg border border-[var(--border)]">
          <button onClick={() => setMode("radial")} className={`px-2.5 py-1 text-xs ${mode === "radial" ? "bg-[var(--accent)] text-[var(--surface)]" : "text-muted hover:text-cloud-white"}`}>Radial</button>
          <button onClick={() => setMode("tree")} className={`px-2.5 py-1 text-xs ${mode === "tree" ? "bg-[var(--accent)] text-[var(--surface)]" : "text-muted hover:text-cloud-white"}`}>Tree</button>
        </div>
        <Button variant="outline" size="sm" onClick={() => fitView({ duration: 300 })} title="Fit to screen (F)">Fit</Button>
        <Button variant="outline" size="sm" onClick={doUndo} disabled={!undoOp}>Undo</Button>
        <Button variant="outline" size="sm" onClick={expandAll} title="Expand every branch">Expand all</Button>
        <Button variant="outline" size="sm" onClick={collapseAll} title="Collapse every branch">Collapse all</Button>

        {/* Connect mode: pick the kind of link, then drag between node handles. */}
        <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-1.5 py-0.5">
          <span className="text-[11px] text-muted">Draw</span>
          {([["off", "Off"], ["hier", "Hierarchy"], ["dep", "Dependency"], ["assoc", "Association"]] as const).map(([k, lbl]) => {
            const val = k === "off" ? null : (k as "hier" | "dep" | "assoc");
            const on = connectKind === val;
            return (
              <button key={k} onClick={() => setConnectKind(val)}
                className={`rounded px-1.5 py-0.5 text-[11px] ${on ? "bg-[var(--accent)] text-[var(--surface)]" : "text-muted hover:text-cloud-white"}`}>
                {lbl}
              </button>
            );
          })}
        </div>

        <label className="flex items-center gap-1 text-xs text-muted">
          <input type="checkbox" checked={showDeps} onChange={(e) => setShowDeps(e.target.checked)} /> Dependencies
        </label>
        <div className="flex items-center gap-1">
          <Input placeholder="New top-level node" value={rootName} onChange={(e) => setRootName(e.target.value)} className="h-8 w-40" />
          <Button size="sm" onClick={addRoot} disabled={!rootName.trim()}>Add</Button>
        </div>
        <div className="ml-auto flex items-center gap-1">
          <Button variant="outline" size="sm" onClick={togglePresent} title="Fullscreen presentation">Present</Button>
          <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>Import CSV</Button>
          <Button variant="outline" size="sm" onClick={exportCsv}>Export CSV</Button>
          <Button variant="outline" size="sm" onClick={exportPng}>PNG</Button>
          <Button variant="outline" size="sm" onClick={exportPdf} title="A3 landscape, print-ready">PDF</Button>
        </div>
      </div>

      <div className={`flex flex-col border border-t-0 border-[var(--border)] md:flex-row ${presenting ? "h-screen rounded-none border-0" : "h-[calc(100vh-13rem)] rounded-b-lg"}`}>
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
              onNodeContextMenu={onNodeContext}
              onEdgeClick={onEdgeClick}
              onConnect={onConnect}
              nodesConnectable={connectKind != null}
              onPaneClick={() => { setSelectedId(null); setHoverId(null); setMenu(null); setSelEdge(null); }}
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

          {presenting && (
            <button onClick={togglePresent} className="absolute right-3 top-3 z-20 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs text-cloud-white shadow-lg">Exit presentation (Esc)</button>
          )}

          {connectKind && (
            <div className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2 rounded-full bg-[var(--accent)] px-3 py-1 text-xs font-medium text-[var(--surface)]">
              Drawing {connectKind === "hier" ? "hierarchy" : connectKind === "assoc" ? "association" : "dependency"} — drag from one node to another. Click “Draw → Off” to finish.
            </div>
          )}

          {toast && (
            <div className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-lg bg-[var(--foreground)] px-3 py-2 text-xs text-[var(--background)]">
              {toast} <button onClick={() => setToast(null)} className="ml-2 underline">dismiss</button>
            </div>
          )}

          {/* Edge editor — retype / state / delete a dependency or association link. */}
          {edgeRel && (
            <div className="absolute right-3 top-3 z-20 w-60 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-xs shadow-xl">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-medium text-cloud-white">Link</span>
                <button onClick={() => setSelEdge(null)} aria-label="Close" className="text-muted hover:text-cloud-white">✕</button>
              </div>
              <p className="mb-2 text-muted">{nameOf(edgeRel.sourceNodeId)} → {nameOf(edgeRel.targetNodeId)}</p>
              <p className="mb-1 text-muted">Type</p>
              <div className="mb-2 flex gap-1">
                {(["DEPENDENCY", "ASSOCIATION"] as const).map((t) => (
                  <button key={t} onClick={() => fire(updateRelationshipAction(edgeRel.id, { type: t }))}
                    className={`flex-1 rounded border px-1.5 py-1 ${edgeRel.type === t ? "border-[var(--accent)] text-[var(--accent)]" : "border-[var(--border)] text-muted hover:text-cloud-white"}`}>
                    {t === "DEPENDENCY" ? "Dependency" : "Association"}
                  </button>
                ))}
              </div>
              <p className="mb-1 text-muted">State</p>
              <div className="mb-3 flex gap-1">
                {(["OK", "BLOCKED", "BROKEN"] as const).map((s) => (
                  <button key={s} onClick={() => fire(updateRelationshipAction(edgeRel.id, { state: s }))}
                    className={`flex-1 rounded border px-1.5 py-1 capitalize ${edgeRel.state === s ? "border-[var(--accent)] text-[var(--accent)]" : "border-[var(--border)] text-muted hover:text-cloud-white"}`}>
                    {s.toLowerCase()}
                  </button>
                ))}
              </div>
              <button onClick={() => fire(removeRelationshipAction(edgeRel.id), () => setSelEdge(null))} className="text-danger hover:underline">Delete link</button>
            </div>
          )}

          {/* Node context menu (right-click). */}
          {menu && menuNode && (
            <div className="fixed z-30 w-52 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1 text-xs shadow-2xl" style={{ left: menu.x, top: menu.y }} onMouseLeave={() => setMenu(null)}>
              <p className="truncate px-2 py-1 font-medium text-cloud-white">{menuNode.label}</p>
              <MenuBtn onClick={() => addNodeUnder(menuNode.id)}>Add child</MenuBtn>
              <MenuBtn onClick={() => addNodeUnder(menuNode.parentId)}>Add sibling</MenuBtn>
              {(struct.childrenOf.get(menuNode.id) ?? 0) > 0 && (
                <MenuBtn onClick={() => { toggleCollapse(menuNode.id); setMenu(null); }}>{collapsed.has(menuNode.id) ? "Expand branch" : "Collapse branch"}</MenuBtn>
              )}
              <MenuBtn onClick={() => { setConnectKind("dep"); setMenu(null); setToast("Drag from this node to the target to link."); }}>Link dependency…</MenuBtn>
              <MenuBtn onClick={() => fire(moveNodeAction(menuNode.id, { positionX: menuNode.positionX, positionY: menuNode.positionY, isPinned: !menuNode.isPinned }), () => setMenu(null))}>{menuNode.isPinned ? "Unpin position" : "Pin position"}</MenuBtn>
              <div className="my-1 border-t border-[var(--border)]" />
              <div className="flex items-center gap-1 px-2 py-0.5"><span className="text-muted">Crit</span>{CRITICALITY.map((c) => <button key={c} title={CRIT_LABEL[c]} onClick={() => quickCrit(c)} className="h-5 w-5 rounded text-[10px] font-bold text-[var(--surface)]" style={{ background: `var(--crit-${c === "CRITICAL" ? "c" : c === "HIGH" ? "h" : c === "MODERATE" ? "m" : "n"})` }}>{c[0]}</button>)}</div>
              <div className="flex items-center gap-1 px-2 py-0.5"><span className="text-muted">Status</span>{NODE_STATUS.map((s) => <button key={s} title={STATUS_LABEL[s]} onClick={() => quickStatus(s)} className="rounded border border-[var(--border)] px-1 text-muted hover:text-cloud-white">{s === "DONE" ? "✓" : s === "IN_PROGRESS" ? "▶" : s === "AT_RISK" ? "!" : "○"}</button>)}</div>
              <div className="my-1 border-t border-[var(--border)]" />
              {menuArm ? (
                <MenuBtn danger onClick={() => fire(deleteNodeAction(menuNode.id, true), () => { setMenu(null); setSelectedId(null); })}>Confirm delete (+ subtree)</MenuBtn>
              ) : (
                <MenuBtn danger onClick={() => setMenuArm(true)}>Delete…</MenuBtn>
              )}
            </div>
          )}
        </div>

        {importOpen && (
          <ImportDialog projectCode={scope.project.code} projectName={scope.project.name} onClose={() => setImportOpen(false)} />
        )}

        {selected && !presenting && (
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
