import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { HealthBadge, ConfidenceBadge, ProgressBar } from "@/components/status";
import { getProjectByCode } from "@/lib/services/project";
import { PROJECTS } from "@/lib/nav";

// Restrict the dynamic segment to the four known project codes. Unknown codes
// are rejected by the framework with a true HTTP 404 (dynamicParams = false),
// which avoids the notFound()-under-dynamic quirk that returns 200.
export const dynamicParams = false;
export const revalidate = 0; // render per request (fresh DB data)

export function generateStaticParams() {
  return PROJECTS.map((p) => ({ code: p.code }));
}

export default async function ProjectOverviewPage({ params }: { params: { code: string } }) {
  const code = params.code;
  const project = await getProjectByCode(code);
  if (!project) notFound();

  const isAIPL = project.code === "AIPL";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <span className="font-mono text-sm font-semibold text-[var(--accent)]">{project.code}</span>
        <h1 className="text-2xl font-semibold text-cloud-white">{project.name}</h1>
        <HealthBadge health={project.health} />
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Progress", value: `${project.progress}%` },
          { label: "Tasks", value: project.counts.tasks },
          { label: "Milestones", value: project.counts.milestones },
          { label: "Open RAID", value: project.counts.raid },
        ].map((k) => (
          <Card key={k.label}>
            <CardContent className="pt-6">
              <p className="text-sm text-muted">{k.label}</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-cloud-white">{k.value}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <Card>
        <CardContent className="space-y-2 pt-6">
          <p className="text-sm text-muted">Overall progress</p>
          <ProgressBar value={project.progress} />
        </CardContent>
      </Card>

      {isAIPL && (
        <Card>
          <CardHeader>
            <CardTitle>AI Product Line Initiatives ({project.initiatives.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {project.initiatives.map((i) => (
                <div
                  key={i.code}
                  className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[var(--accent)]">{i.code}</span>
                    <span className="text-sm text-cloud-white">{i.name ?? "Awaiting data"}</span>
                  </div>
                  <ConfidenceBadge confidence={i.dataConfidence} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {!isAIPL && (
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted">
              {project.description ?? "No description yet. Project detail workspace (tasks, milestones, RAID, decisions, stakeholders) arrives in Phase 2."}
            </p>
          </CardContent>
        </Card>
      )}

      <div className="flex items-center gap-4">
        <Link
          href={`/projects/${project.code}/workspace`}
          className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-lab-black hover:bg-[var(--accent)]/90"
        >
          Open workspace →
        </Link>
        <Link href="/portfolio" className="text-sm text-[var(--accent)] hover:underline">
          ← Back to portfolio
        </Link>
        {isAIPL && <Badge variant="muted">Consolidated landscape + 33 maps: Phase 4</Badge>}
      </div>
    </div>
  );
}
