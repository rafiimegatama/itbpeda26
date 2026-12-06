"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { MapClient } from "@/components/architecture/map-client";
import { ListView, MatrixView, RoadmapView, RaidView, HistoryView, type HistoryEntry } from "@/components/architecture/views";
import { Input, Select } from "@/components/workspace/fields";
import type { Scope, MapFilter } from "@/components/architecture/architecture-map-engine";
import type { ScopeNode } from "@/components/architecture/node-detail-panel";
import {
  CRITICALITY, NODE_STATUS, CRIT_LABEL, STATUS_LABEL, percentComplete, needsAction, jakartaToday,
} from "@/lib/domain/architecture";

type RelPair = { sourceNodeId: string; targetNodeId: string };
type GlobalNode = { id: string; label: string; projectCode: string };
type View = "map" | "list" | "matrix" | "roadmap" | "raid" | "history";
const VIEWS: View[] = ["map", "list", "matrix", "roadmap", "raid", "history"];

function matches(n: ScopeNode, f: MapFilter): boolean {
  if (f.criticality && n.criticality !== f.criticality) return false;
  if (f.status === "__OPEN__") return n.status !== "DONE";
  if (f.status && n.status !== f.status) return false;
  return true;
}

type Kpis = { total: number; criticalOpen: number; atRisk: number; pctComplete: number; needsAction: number };

export function ArchitectureWorkspace({ scope, allRelationships, globalIndex, history, kpis }: { scope: Scope; allRelationships: RelPair[]; globalIndex: GlobalNode[]; history: HistoryEntry[]; kpis?: Kpis }) {
  const today = jakartaToday();
  const [view, setView] = useState<View>("map");
  const [filter, setFilter] = useState<MapFilter>({ criticality: "", status: "" });
  const [needsOnly, setNeedsOnly] = useState(false);
  const [query, setQuery] = useState("");

  const items = scope.nodes;
  // KPIs come from the server (single source); fall back to client calc if absent.
  const criticalOpen = kpis?.criticalOpen ?? items.filter((n) => n.criticality === "CRITICAL" && n.status !== "DONE").length;
  const atRisk = kpis?.atRisk ?? items.filter((n) => n.status === "AT_RISK").length;
  const pct = kpis?.pctComplete ?? percentComplete(items);
  const total = kpis?.total ?? items.length;
  const actionCount = kpis?.needsAction ?? items.filter((n) => needsAction(n as never, today)).length;

  const filtered = useMemo(
    () => items.filter((n) => matches(n, filter) && (!needsOnly || needsAction(n as never, today)) && (!query || n.label.toLowerCase().includes(query.toLowerCase()))),
    [items, filter, needsOnly, query, today],
  );

  const searchHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return globalIndex.filter((g) => g.label.toLowerCase().includes(q) && g.projectCode !== scope.project.code).slice(0, 6);
  }, [query, globalIndex, scope.project.code]);

  const kpi = (label: string, value: string | number, active: boolean, onClick: () => void) => (
    <button onClick={onClick} aria-pressed={active}
      className={cn("flex min-w-[120px] flex-col rounded-lg border px-3 py-2 text-left", active ? "border-[var(--accent)]" : "border-[var(--border)] bg-[var(--surface)]")}>
      <span className="font-mono text-xl font-semibold text-cloud-white">{value}</span>
      <span className="text-xs text-muted">{label}</span>
    </button>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {kpi("Total items", total, !filter.criticality && !filter.status && !needsOnly, () => { setFilter({ criticality: "", status: "" }); setNeedsOnly(false); })}
        {kpi("Critical open", criticalOpen, filter.criticality === "CRITICAL" && filter.status === "__OPEN__", () => { setFilter({ criticality: "CRITICAL", status: "__OPEN__" }); setNeedsOnly(false); })}
        {kpi("At Risk", atRisk, filter.status === "AT_RISK" && !filter.criticality, () => { setFilter({ criticality: "", status: "AT_RISK" }); setNeedsOnly(false); })}
        {kpi("% Complete", `${pct}%`, filter.status === "DONE", () => { setFilter({ criticality: "", status: "DONE" }); setNeedsOnly(false); })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select value={filter.criticality} onChange={(e) => setFilter((f) => ({ ...f, criticality: e.target.value }))} aria-label="Filter criticality">
          <option value="">All criticality</option>
          {CRITICALITY.map((c) => <option key={c} value={c}>{CRIT_LABEL[c]}</option>)}
        </Select>
        <Select value={filter.status} onChange={(e) => setFilter((f) => ({ ...f, status: e.target.value }))} aria-label="Filter status">
          <option value="">All status</option>
          <option value="__OPEN__">Not done</option>
          {NODE_STATUS.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </Select>
        <button onClick={() => { setNeedsOnly((v) => !v); if (view === "map") setView("list"); }}
          className={cn("rounded-full border px-3 py-1 text-xs", needsOnly ? "border-amber text-amber" : "border-[var(--border)] text-muted hover:text-cloud-white")}>
          ▲ {actionCount} needs action
        </button>
        <div className="relative ml-auto">
          <Input type="search" placeholder="Search items…" value={query} onChange={(e) => setQuery(e.target.value)} className="w-52" aria-label="Search items" />
          {searchHits.length > 0 && (
            <div className="absolute right-0 z-20 mt-1 w-64 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1 text-xs shadow-xl">
              <p className="px-2 py-1 text-muted">In other projects:</p>
              {searchHits.map((h) => (
                <Link key={h.id} href={`/architecture/${h.projectCode}`} className="block truncate rounded px-2 py-1 text-cloud-white hover:bg-[var(--background)]">
                  {h.label} · {h.projectCode}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex gap-1 border-b border-[var(--border)]">
        {VIEWS.map((v) => (
          <button key={v} onClick={() => setView(v)}
            className={cn("border-b-2 px-3 py-1.5 text-sm capitalize", view === v ? "border-[var(--accent)] text-[var(--accent)]" : "border-transparent text-muted hover:text-cloud-white")}>
            {v}
          </button>
        ))}
      </div>

      {view === "map" ? (
        <MapClient scope={scope} filter={filter} allRelationships={allRelationships} globalIndex={globalIndex} />
      ) : (
        <div className="rounded-lg border border-[var(--border)] bg-[var(--background)]">
          {view === "list" && <ListView nodes={filtered} />}
          {view === "matrix" && <MatrixView nodes={items} onCell={(c, s) => { setFilter({ criticality: c, status: s }); setNeedsOnly(false); setView("list"); }} />}
          {view === "roadmap" && <RoadmapView nodes={filtered} />}
          {view === "raid" && <RaidView nodes={items} raid={scope.raid} />}
          {view === "history" && <HistoryView logs={history} />}
        </div>
      )}
    </div>
  );
}
