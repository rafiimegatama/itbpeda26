import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { getReportData } from "@/lib/services/architecture";
import { ReportExport } from "@/components/architecture/report-export";

export const dynamic = "force-dynamic";

const RAG_VARIANT: Record<string, "danger" | "warning" | "positive" | "muted"> = { Red: "danger", Amber: "warning", Green: "positive", "No data": "muted" };

export default async function ReportPage() {
  const data = await getReportData();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Link href="/architecture" className="text-sm text-[var(--accent)] hover:underline">← Enterprise Data Map</Link>
          <h1 className="mt-1 text-2xl font-semibold text-cloud-white">Steering Committee report</h1>
          <p className="text-sm text-muted">Generated {data.generatedAt} (Asia/Jakarta). Figures computed from node data.</p>
        </div>
        <ReportExport />
      </div>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted">Portfolio status</h2>
        <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-[var(--surface)] text-xs uppercase tracking-wider text-muted">
              <tr><th className="px-3 py-2 text-left">Project</th><th className="px-3 py-2 text-left">RAG</th><th className="px-3 py-2 text-left">Complete</th><th className="px-3 py-2 text-left">Overdue</th><th className="px-3 py-2 text-left">Critical open</th><th className="px-3 py-2 text-left">Budget used</th></tr>
            </thead>
            <tbody>
              {data.projects.map((p) => (
                <tr key={p.code} className="border-t border-[var(--border)]">
                  <td className="px-3 py-2 text-cloud-white">{p.name}</td>
                  <td className="px-3 py-2"><Badge variant={RAG_VARIANT[p.rag] ?? "muted"}>{p.rag}</Badge></td>
                  <td className="px-3 py-2 font-mono text-muted">{p.pct}%</td>
                  <td className="px-3 py-2 font-mono text-muted">{p.overdue}</td>
                  <td className="px-3 py-2 font-mono text-muted">{p.criticalOpen}</td>
                  <td className="px-3 py-2 font-mono text-muted">{p.budgetUsedPct == null ? "—" : `${p.budgetUsedPct}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted">Top risks</h2>
        {data.topRisks.length === 0 ? <p className="text-sm text-muted">None.</p> : (
          <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-[var(--surface)] text-xs uppercase tracking-wider text-muted">
                <tr><th className="px-3 py-2 text-left">Item</th><th className="px-3 py-2 text-left">Project</th><th className="px-3 py-2 text-left">Criticality</th><th className="px-3 py-2 text-left">Condition</th><th className="px-3 py-2 text-left">PIC</th></tr>
              </thead>
              <tbody>
                {data.topRisks.map((r, i) => (
                  <tr key={i} className="border-t border-[var(--border)]">
                    <td className="px-3 py-2 text-cloud-white">{r.label}</td>
                    <td className="px-3 py-2 font-mono text-xs text-[var(--accent)]">{r.projectCode}</td>
                    <td className="px-3 py-2 text-muted">{r.criticality}</td>
                    <td className="px-3 py-2 text-muted">{r.condition}</td>
                    <td className="px-3 py-2 text-muted">{r.owner}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted">Decisions / actions needed</h2>
        {data.decisionsNeeded.length === 0 ? <p className="text-sm text-muted">None.</p> : (
          <ol className="list-decimal space-y-1 pl-5 text-sm text-cloud-white">
            {data.decisionsNeeded.map((s, i) => <li key={i}>{s}</li>)}
          </ol>
        )}
      </section>
    </div>
  );
}
