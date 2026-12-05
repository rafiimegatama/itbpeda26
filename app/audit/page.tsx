import { listAuditLogs } from "@/lib/services/audit";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

function fmt(d: Date) {
  return new Date(d).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

export default async function AuditPage() {
  const logs = await listAuditLogs(100);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold text-cloud-white">Audit Trail</h1>
        <Badge variant="muted">Append-only</Badge>
      </div>
      <p className="text-sm text-muted">
        Immutable record of changes. Full filters and before/after diff drawer arrive in Phase 3.
      </p>

      <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-[var(--surface)]">
            <tr className="text-left text-xs uppercase tracking-wider text-muted">
              <th className="px-3 py-2">Time</th>
              <th className="px-3 py-2">Actor</th>
              <th className="px-3 py-2">Action</th>
              <th className="px-3 py-2">Entity</th>
              <th className="px-3 py-2">Source</th>
              <th className="px-3 py-2">Before → After</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-sm text-muted">No audited changes yet.</td>
              </tr>
            ) : (
              logs.map((l) => (
                <tr key={l.id} className="border-t border-[var(--border)]">
                  <td className="px-3 py-2 text-muted">{fmt(l.createdAt)}</td>
                  <td className="px-3 py-2 text-cloud-white">{l.actor?.name ?? "system"}</td>
                  <td className="px-3 py-2 font-mono text-xs text-[var(--accent)]">{l.action}</td>
                  <td className="px-3 py-2 text-muted">{l.entityType}</td>
                  <td className="px-3 py-2 text-muted">{l.sourceType}</td>
                  <td className="px-3 py-2 font-mono text-[11px] text-muted">
                    {(l.beforeSnapshot ? l.beforeSnapshot : "—")} → {(l.afterSnapshot ? l.afterSnapshot : "—")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
