import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { HealthBadge, ProgressBar } from "@/components/status";
import { getPortfolioSummary } from "@/lib/services/portfolio";

export const dynamic = "force-dynamic";

function fmtDate(d: Date) {
  return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default async function DashboardPage() {
  const s = await getPortfolioSummary();

  const kpis = [
    { label: "Total Projects", value: String(s.totalProjects) },
    { label: "Total Initiatives", value: String(s.totalInitiatives), note: `AIPL: ${s.aiplInitiatives}` },
    { label: "Pending Approvals", value: String(s.pendingApprovals) },
    { label: "Open Risks / Issues", value: `${s.openRisks} / ${s.openIssues}` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold text-cloud-white">Executive Portfolio Dashboard</h1>
        <HealthBadge health={s.overallHealth} />
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label}>
            <CardContent className="pt-6">
              <p className="text-sm text-muted">{k.label}</p>
              <p className="mt-1 font-mono text-3xl font-semibold text-cloud-white">{k.value}</p>
              {k.note && <p className="mt-1 text-xs text-muted">{k.note}</p>}
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Portfolio Progress</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="font-mono text-4xl font-semibold text-cloud-white">
              {s.portfolioProgress}
              <span className="text-xl text-muted">%</span>
            </p>
            <ProgressBar value={s.portfolioProgress} />
            <p className="text-xs text-muted">Weighted mean of project progress (applied values only).</p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Upcoming Milestones</CardTitle>
          </CardHeader>
          <CardContent>
            {s.upcomingMilestones.length === 0 ? (
              <p className="text-sm text-muted">No milestones due in the next 30 days.</p>
            ) : (
              <ul className="space-y-2">
                {s.upcomingMilestones.map((m) => (
                  <li key={m.id} className="flex items-center justify-between text-sm">
                    <span className="truncate text-cloud-white">
                      <span className="mr-2 font-mono text-xs text-[var(--accent)]">{m.projectCode}</span>
                      {m.name}
                    </span>
                    <span className="shrink-0 text-muted">{fmtDate(m.dueDate)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Recent Updates</CardTitle>
          </CardHeader>
          <CardContent>
            {s.recentUpdates.length === 0 ? (
              <p className="text-sm text-muted">No audited changes yet.</p>
            ) : (
              <ul className="space-y-2">
                {s.recentUpdates.map((r) => (
                  <li key={r.id} className="flex items-center justify-between text-sm">
                    <span className="truncate text-cloud-white">
                      {r.action} · {r.entityType}
                    </span>
                    <span className="shrink-0 text-muted">{r.actor}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Data Notice</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted">
            Metrics are computed from persisted records only. Projects and the 33 AI Product Line
            initiatives (AIPL-001..033) are seeded as placeholders; progress, health, milestones,
            and RAID are 0/empty until real data is entered or approved. No values are fabricated.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
