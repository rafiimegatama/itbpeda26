import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectScope, getAllRelationships, listGlobalNodeIndex, historyForProject, getProjectKpis } from "@/lib/services/architecture";
import { ArchitectureWorkspace } from "@/components/architecture/architecture-workspace";
import { PROJECTS } from "@/lib/nav";

export const dynamicParams = false;
export const revalidate = 0;

export function generateStaticParams() {
  return PROJECTS.map((p) => ({ projectCode: p.code }));
}

export default async function ProjectMapPage({ params }: { params: { projectCode: string } }) {
  const scope = await getProjectScope(params.projectCode);
  if (!scope) notFound();
  const [allRelationships, globalIndex, history, kpis] = await Promise.all([
    getAllRelationships(), listGlobalNodeIndex(), historyForProject(params.projectCode, 150), getProjectKpis(params.projectCode),
  ]);
  const historyDto = history.map((h) => ({ id: h.id, action: h.action, entityType: h.entityType, actor: h.actor, createdAt: h.createdAt, reason: h.reason }));

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <Link href="/architecture" className="text-sm text-[var(--accent)] hover:underline">← Enterprise Data Map</Link>
        <span className="font-mono text-sm font-semibold text-[var(--accent)]">{scope.project.code}</span>
        <h1 className="text-xl font-semibold text-cloud-white">{scope.project.name} — Surrounding</h1>
      </div>
      <ArchitectureWorkspace scope={scope} allRelationships={allRelationships} globalIndex={globalIndex} history={historyDto} kpis={kpis} />
    </div>
  );
}
