import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { HealthBadge, ProgressBar } from "@/components/status";
import { listProjects } from "@/lib/services/project";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const projects = await listProjects();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-cloud-white">Projects</h1>

      {projects.length === 0 ? (
        <Card className="p-6 text-sm text-muted">No projects seeded yet.</Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {projects.map((p) => (
            <Link key={p.code} href={`/projects/${p.code}`}>
              <Card className="transition-colors hover:border-[var(--accent)]">
                <CardContent className="space-y-3 pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-[var(--accent)]">{p.code}</span>
                      <span className="text-cloud-white">{p.name}</span>
                    </div>
                    <HealthBadge health={p.health} />
                  </div>
                  <ProgressBar value={p.progress} />
                  <div className="flex gap-4 text-xs text-muted">
                    <span>{p.progress}% progress</span>
                    <span>{p.initiativeCount} initiatives</span>
                    <span>{p.openRaid} open RAID</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
