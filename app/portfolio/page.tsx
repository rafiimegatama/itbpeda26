import Link from "next/link";
import { Card } from "@/components/ui/card";
import { HealthBadge, ProgressBar } from "@/components/status";
import { listProjects } from "@/lib/services/project";

export const dynamic = "force-dynamic";

function fmtDate(d: Date) {
  return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default async function PortfolioPage() {
  const projects = await listProjects();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-cloud-white">Project Portfolio</h1>

      {projects.length === 0 ? (
        <Card className="p-6 text-sm text-muted">No projects seeded yet.</Card>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-separate border-spacing-y-2 text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-muted">
                <th className="px-4 py-2">Project</th>
                <th className="px-4 py-2">Health</th>
                <th className="px-4 py-2">Progress</th>
                <th className="px-4 py-2">Initiatives</th>
                <th className="px-4 py-2">Open RAID</th>
                <th className="px-4 py-2">Next Milestone</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.code} className="bg-[var(--surface)]">
                  <td className="rounded-l-lg px-4 py-3">
                    <Link href={`/projects/${p.code}`} className="flex items-center gap-2 hover:underline">
                      <span className="font-mono text-xs font-semibold text-[var(--accent)]">{p.code}</span>
                      <span className="text-cloud-white">{p.name}</span>
                    </Link>
                  </td>
                  <td className="px-4 py-3"><HealthBadge health={p.health} /></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-24"><ProgressBar value={p.progress} /></div>
                      <span className="font-mono text-xs text-muted">{p.progress}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-muted">{p.initiativeCount}</td>
                  <td className="px-4 py-3 font-mono text-muted">{p.openRaid}</td>
                  <td className="rounded-r-lg px-4 py-3 text-muted">
                    {p.nextMilestone ? `${p.nextMilestone.name} · ${fmtDate(p.nextMilestone.dueDate)}` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
