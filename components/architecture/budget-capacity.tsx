"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/workspace/fields";
import { runAction } from "@/components/workspace/runner";
import { upsertBudgetAction } from "@/app/actions/architecture";

type BudgetRow = { code: string; name: string; planned: number | null; actual: number | null; usedPct: number | null };
type CapRow = { pic: string; open: number; critical: number; highLoad: boolean };

function BudgetEditRow({ row, projectId }: { row: BudgetRow; projectId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [planned, setPlanned] = useState(row.planned?.toString() ?? "");
  const [actual, setActual] = useState(row.actual?.toString() ?? "");
  const [err, setErr] = useState<string | null>(null);
  const dirty = (planned || "") !== (row.planned?.toString() ?? "") || (actual || "") !== (row.actual?.toString() ?? "");
  const used = Number(planned) ? Math.round((Number(actual || 0) / Number(planned)) * 100) : null;

  function save() {
    start(async () => {
      setErr(null);
      const e = await runAction(
        () => upsertBudgetAction({ projectId, plannedAmount: planned === "" ? null : Number(planned), actualAmount: actual === "" ? null : Number(actual), dataConfidence: "PLACEHOLDER" }),
        () => router.refresh(),
      );
      if (e) setErr(e);
    });
  }

  return (
    <tr className="border-t border-[var(--border)]">
      <td className="px-3 py-2 text-cloud-white">{row.name}</td>
      <td className="px-3 py-2"><Input type="number" min={0} value={planned} onChange={(e) => setPlanned(e.target.value)} className="h-8 w-24" aria-label={`Planned ${row.code}`} /></td>
      <td className="px-3 py-2"><Input type="number" min={0} value={actual} onChange={(e) => setActual(e.target.value)} className="h-8 w-24" aria-label={`Actual ${row.code}`} /></td>
      <td className="px-3 py-2 font-mono"><span className={used != null && used > 100 ? "text-danger" : "text-muted"}>{used == null ? "—" : `${used}%`}</span></td>
      <td className="px-3 py-2"><Button size="sm" onClick={save} disabled={pending || !dirty}>Save</Button>{err && <span className="ml-2 text-xs text-danger">{err}</span>}</td>
    </tr>
  );
}

export function BudgetCapacity({ budgets, projectIds, capacity }: { budgets: BudgetRow[]; projectIds: Record<string, string>; capacity: CapRow[] }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">Budget (Rp juta)</h2>
        <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
          <table className="w-full min-w-[420px] text-sm">
            <thead className="bg-[var(--surface)] text-xs uppercase tracking-wider text-muted">
              <tr><th className="px-3 py-2 text-left">Project</th><th className="px-3 py-2 text-left">Planned</th><th className="px-3 py-2 text-left">Actual</th><th className="px-3 py-2 text-left">Used</th><th className="px-3 py-2"></th></tr>
            </thead>
            <tbody>{budgets.map((b) => <BudgetEditRow key={b.code} row={b} projectId={projectIds[b.code]} />)}</tbody>
          </table>
        </div>
        <p className="text-xs text-muted">Values are entered here (no external source). Confidence: placeholder until confirmed.</p>
      </div>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">Capacity — open items per PIC</h2>
        <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
          <table className="w-full min-w-[360px] text-sm">
            <thead className="bg-[var(--surface)] text-xs uppercase tracking-wider text-muted">
              <tr><th className="px-3 py-2 text-left">PIC</th><th className="px-3 py-2 text-left">Open</th><th className="px-3 py-2 text-left">Critical</th><th className="px-3 py-2 text-left">Load</th></tr>
            </thead>
            <tbody>
              {capacity.length === 0 ? <tr><td colSpan={4} className="px-3 py-4 text-center text-muted">No assigned open items.</td></tr> : capacity.map((c) => (
                <tr key={c.pic} className="border-t border-[var(--border)]">
                  <td className="px-3 py-2 text-cloud-white">{c.pic}</td>
                  <td className="px-3 py-2 font-mono text-muted">{c.open}</td>
                  <td className="px-3 py-2 font-mono text-muted">{c.critical}</td>
                  <td className="px-3 py-2">{c.highLoad ? <Badge variant="danger">High load</Badge> : <span className="text-muted">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted">More than 8 open items flags high load.</p>
      </div>
    </div>
  );
}
