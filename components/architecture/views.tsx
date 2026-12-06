"use client";

import { Badge } from "@/components/ui/badge";
import type { ScopeNode, ScopeRaid } from "@/components/architecture/node-detail-panel";
import {
  CRIT_RANK, CRIT_LABEL, CRIT_LETTER, STATUS_LABEL, STATUS_GLYPH, NODE_STATUS, CRITICALITY,
  isOverdue, dateKey, slipDays, jakartaToday,
} from "@/lib/domain/architecture";

const STATUS_ORDER = ["AT_RISK", "IN_PROGRESS", "PLANNED", "DONE"];
const critVariant = (c: string | null): "danger" | "warning" | "muted" =>
  c === "CRITICAL" ? "danger" : c === "HIGH" ? "warning" : "muted";

function CritTag({ c }: { c: string | null }) {
  return <Badge variant={critVariant(c)}>{c ? CRIT_LABEL[c] : "Belum diisi"}</Badge>;
}

export function ListView({ nodes }: { nodes: ScopeNode[] }) {
  const today = jakartaToday();
  const rows = [...nodes].sort(
    (a, b) =>
      (CRIT_RANK[a.criticality ?? ""] ?? 9) - (CRIT_RANK[b.criticality ?? ""] ?? 9) ||
      STATUS_ORDER.indexOf(a.status ?? "") - STATUS_ORDER.indexOf(b.status ?? "") ||
      a.label.localeCompare(b.label),
  );
  if (rows.length === 0) return <p className="p-4 text-sm text-muted">No items.</p>;
  return (
    <div className="overflow-x-auto p-4">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-[var(--surface)] text-xs uppercase tracking-wider text-muted">
          <tr><th className="px-3 py-2 text-left">Item</th><th className="px-3 py-2 text-left">Criticality</th><th className="px-3 py-2 text-left">Status</th><th className="px-3 py-2 text-left">PIC</th><th className="px-3 py-2 text-left">Target</th></tr>
        </thead>
        <tbody>
          {rows.map((n) => (
            <tr key={n.id} className="border-t border-[var(--border)]">
              <td className="px-3 py-2 text-cloud-white">{n.label}</td>
              <td className="px-3 py-2"><CritTag c={n.criticality} /></td>
              <td className="px-3 py-2 text-muted">{n.status ? `${STATUS_GLYPH[n.status]} ${STATUS_LABEL[n.status]}` : "Belum diisi"}</td>
              <td className="px-3 py-2 text-muted">{n.ownerName ?? "Belum diisi"}</td>
              <td className="px-3 py-2 text-muted">{dateKey(n.targetDate) ?? "—"}{isOverdue(n as never, today) ? <span className="ml-1 text-danger">(overdue)</span> : null}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function MatrixView({ nodes, onCell }: { nodes: ScopeNode[]; onCell: (crit: string, status: string) => void }) {
  return (
    <div className="overflow-x-auto p-4">
      <p className="mb-2 text-xs text-muted">Item counts by criticality × status. Click a number to filter the list.</p>
      <table className="w-full min-w-[560px] text-sm">
        <thead className="bg-[var(--surface)] text-xs uppercase tracking-wider text-muted">
          <tr><th className="px-3 py-2 text-left">Criticality</th>{NODE_STATUS.map((s) => <th key={s} className="px-3 py-2 text-center">{STATUS_LABEL[s]}</th>)}</tr>
        </thead>
        <tbody>
          {CRITICALITY.map((c) => (
            <tr key={c} className="border-t border-[var(--border)]">
              <td className="px-3 py-2"><CritTag c={c} /></td>
              {NODE_STATUS.map((s) => {
                const v = nodes.filter((n) => n.criticality === c && n.status === s).length;
                const hot = v > 0 && s !== "DONE" && (c === "CRITICAL" || c === "HIGH");
                return (
                  <td key={s} className="px-3 py-2 text-center" style={hot ? { background: "color-mix(in srgb, var(--danger,#F2566B) 12%, transparent)" } : undefined}>
                    {v ? <button onClick={() => onCell(c, s)} className="font-mono text-cloud-white hover:text-[var(--accent)]">{v}</button> : <span className="text-muted">–</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function RoadmapView({ nodes }: { nodes: ScopeNode[] }) {
  const today = jakartaToday();
  const dated = nodes.filter((n) => dateKey(n.targetDate));
  if (dated.length === 0) return <p className="p-4 text-sm text-muted">No items with a target date.</p>;
  const stamps = [today, ...dated.flatMap((n) => [dateKey(n.targetDate)!, dateKey(n.baselineDate) ?? dateKey(n.targetDate)!])].map((d) => Date.parse(d));
  const lo = Math.min(...stamps), hi = Math.max(...stamps);
  const pct = (d: string) => (((Date.parse(d) - lo) / ((hi - lo) || 1)) * 100).toFixed(1);
  const sorted = [...dated].sort((a, b) => dateKey(a.targetDate)!.localeCompare(dateKey(b.targetDate)!));
  return (
    <div className="space-y-2 p-4">
      <p className="text-xs text-muted">◆ target · ◇ baseline · vertical line = today ({today}).</p>
      {sorted.map((n) => {
        const t = dateKey(n.targetDate)!;
        const slip = slipDays(n.baselineDate, n.targetDate);
        return (
          <div key={n.id} className="grid grid-cols-[minmax(140px,220px)_1fr] items-center gap-3 border-b border-[var(--border)] py-1">
            <div className="truncate">
              <span className="text-cloud-white">{n.label}</span>
              <div className="text-xs text-muted">{t}{isOverdue(n as never, today) ? <b className="ml-1 text-danger">overdue</b> : null}{slip ? ` · slip ${slip > 0 ? "+" : ""}${slip}d` : ""}</div>
            </div>
            <div className="relative h-7">
              <i className="absolute bottom-0 top-0 border-l-2 border-[var(--accent)]" style={{ left: `${pct(today)}%` }} />
              {slip ? <span className="absolute top-0.5 -translate-x-1/2 text-muted" style={{ left: `${pct(dateKey(n.baselineDate)!)}%` }}>◇</span> : null}
              <span className="absolute top-0.5 -translate-x-1/2" style={{ left: `${pct(t)}%`, color: n.criticality === "CRITICAL" ? "var(--danger,#F2566B)" : "#F5B544" }}>{n.status === "DONE" ? "✓" : "◆"}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export type HistoryEntry = { id: string; action: string; entityType: string; actor: string; createdAt: string; reason: string };

export function HistoryView({ logs }: { logs: HistoryEntry[] }) {
  if (logs.length === 0) return <p className="p-4 text-sm text-muted">No changes recorded for this project yet.</p>;
  return (
    <div className="overflow-x-auto p-4">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-[var(--surface)] text-xs uppercase tracking-wider text-muted">
          <tr><th className="px-3 py-2 text-left">When</th><th className="px-3 py-2 text-left">Who</th><th className="px-3 py-2 text-left">Action</th><th className="px-3 py-2 text-left">Entity</th><th className="px-3 py-2 text-left">Reason</th></tr>
        </thead>
        <tbody>
          {logs.map((l) => (
            <tr key={l.id} className="border-t border-[var(--border)]">
              <td className="px-3 py-2 text-muted">{new Date(l.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</td>
              <td className="px-3 py-2 text-cloud-white">{l.actor}</td>
              <td className="px-3 py-2 font-mono text-xs text-[var(--accent)]">{l.action}</td>
              <td className="px-3 py-2 text-muted">{l.entityType}</td>
              <td className="px-3 py-2 text-muted">{l.reason || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function RaidView({ nodes, raid }: { nodes: ScopeNode[]; raid: ScopeRaid[] }) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const open = raid.filter((r) => r.status !== "CLOSED" && r.status !== "ACCEPTED");
  if (open.length === 0) return <p className="p-4 text-sm text-muted">No open RAID items. Add them from a node&apos;s detail.</p>;
  const sorted = [...open].sort((a, b) => (CRIT_RANK[byId.get(a.archNodeId ?? "")?.criticality ?? ""] ?? 9) - (CRIT_RANK[byId.get(b.archNodeId ?? "")?.criticality ?? ""] ?? 9));
  return (
    <div className="overflow-x-auto p-4">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-[var(--surface)] text-xs uppercase tracking-wider text-muted">
          <tr><th className="px-3 py-2 text-left">Item</th><th className="px-3 py-2 text-left">Type</th><th className="px-3 py-2 text-left">Title</th><th className="px-3 py-2 text-left">Mitigation</th><th className="px-3 py-2 text-left">Due</th></tr>
        </thead>
        <tbody>
          {sorted.map((r) => {
            const node = byId.get(r.archNodeId ?? "");
            return (
              <tr key={r.id} className="border-t border-[var(--border)]">
                <td className="px-3 py-2"><span className="text-cloud-white">{node?.label ?? "—"}</span> {node?.criticality && <span className="ml-1 font-mono text-xs text-muted">{CRIT_LETTER[node.criticality]}</span>}</td>
                <td className="px-3 py-2 font-mono text-xs text-[var(--accent)]">{r.type}</td>
                <td className="px-3 py-2 text-cloud-white">{r.title}</td>
                <td className="px-3 py-2 text-muted">{r.mitigation ?? "Belum ada"}</td>
                <td className="px-3 py-2 text-muted">{dateKey(r.dueDate) ?? "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
