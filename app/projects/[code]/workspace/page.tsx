import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getProjectByCode } from "@/lib/services/project";
import { listTasks } from "@/lib/services/task";
import { listMilestones } from "@/lib/services/milestone";
import { listRaid } from "@/lib/services/raid";
import { listDecisions } from "@/lib/services/decision";
import { listStakeholders, listAssignments } from "@/lib/services/stakeholder";
import { PROJECTS } from "@/lib/nav";
import { WorkspaceTabs } from "@/components/workspace/workspace-tabs";

export const dynamicParams = false;
export const revalidate = 0;

export function generateStaticParams() {
  return PROJECTS.map((p) => ({ code: p.code }));
}

export default async function WorkspacePage({ params }: { params: { code: string } }) {
  const project = await getProjectByCode(params.code);
  if (!project) notFound();

  const dbProject = await prisma.project.findUniqueOrThrow({ where: { code: params.code } });
  const projectId = dbProject.id;

  const [tasks, milestones, raid, decisions, stakeholders, assignments] = await Promise.all([
    listTasks({ projectId }),
    listMilestones({ projectId }),
    listRaid({ projectId }),
    listDecisions({ projectId }),
    listStakeholders(),
    listAssignments(projectId),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <span className="font-mono text-sm font-semibold text-[var(--accent)]">{project.code}</span>
        <h1 className="text-2xl font-semibold text-cloud-white">{project.name} — Workspace</h1>
      </div>
      <Link href={`/projects/${project.code}`} className="text-sm text-[var(--accent)] hover:underline">
        ← Project overview
      </Link>

      <WorkspaceTabs
        code={project.code}
        projectId={projectId}
        health={project.health}
        progress={project.progress}
        counts={project.counts}
        stakeholders={stakeholders.map((s) => ({ id: s.id, name: s.name }))}
        taskOptions={tasks.map((t) => ({ id: t.id, title: t.title }))}
        tasks={tasks.map((t) => ({
          id: t.id,
          title: t.title,
          status: t.status,
          ownerName: t.owner?.name ?? null,
          dueDateISO: t.dueDate ? t.dueDate.toISOString() : null,
          dependsOnTitle: t.dependsOn?.title ?? null,
          projectCode: t.project.code,
        }))}
        milestones={milestones.map((m) => ({
          id: m.id,
          name: m.name,
          status: m.status,
          dueDateISO: m.dueDate.toISOString(),
          projectCode: m.project.code,
        }))}
        raid={raid.map((r) => ({
          id: r.id,
          type: r.type,
          title: r.title,
          severity: r.severity,
          status: r.status,
          ownerName: r.owner?.name ?? null,
          projectCode: r.project.code,
        }))}
        decisions={decisions.map((d) => ({
          id: d.id,
          title: d.title,
          status: d.status,
          outcome: d.outcome,
          actionCount: d.actionItems.length,
          projectCode: d.project.code,
        }))}
        assignments={assignments.map((a) => ({
          id: a.id,
          name: a.stakeholder.name,
          email: a.stakeholder.email,
          assignmentRole: a.assignmentRole,
          isPrimaryPIC: a.isPrimaryPIC,
        }))}
      />
    </div>
  );
}
