import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { portfolioSummary, listCrossProjectLinks, listGlobalNodeIndex, listBudgets, getCapacity } from "@/lib/services/architecture";
import { prisma } from "@/lib/db";
import { PortfolioDeps } from "@/components/architecture/portfolio-deps";
import { BudgetCapacity } from "@/components/architecture/budget-capacity";
import { projectRag, percentComplete, isOverdue, RAG_LABEL, jakartaToday, type ArchNodeLike } from "@/lib/domain/architecture";

export const dynamic = "force-dynamic";

const RAG_VARIANT: Record<string, "danger" | "warning" | "positive" | "muted"> = { RED: "danger", AMBER: "warning", GREEN: "positive", NO_DATA: "muted" };

export default async function ArchitecturePage() {
  const today = jakartaToday();
  const [projects, crossLinks, index, budgets, capacity, projectRows] = await Promise.all([
    portfolioSummary(), listCrossProjectLinks(), listGlobalNodeIndex(), listBudgets(), getCapacity(),
    prisma.project.findMany({ select: { code: true, id: true } }),
  ]);
  const projectIds = Object.fromEntries(projectRows.map((p) => [p.code, p.id]));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-cloud-white">Enterprise Data Map</h1>
        <Link href="/architecture/report" className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm text-[var(--accent)] hover:bg-[var(--surface)]">SteerCo report →</Link>
      </div>
      <p className="text-sm text-muted">
        Surrounding architecture per project. Open a project to view and edit its map. RAG, overdue, and completion
        are computed from node data (empty project = &quot;No data&quot;, not Green).
      </p>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-separate border-spacing-y-2 text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-muted">
              <th className="px-4 py-2">Project</th>
              <th className="px-4 py-2">RAG</th>
              <th className="px-4 py-2">Complete</th>
              <th className="px-4 py-2">Items</th>
              <th className="px-4 py-2">Overdue</th>
              <th className="px-4 py-2">Critical open</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((p) => {
              const nodes = p.nodes as ArchNodeLike[];
              const rag = projectRag(nodes, today);
              const overdue = nodes.filter((n) => isOverdue(n, today)).length;
              const criticalOpen = nodes.filter((n) => n.criticality === "CRITICAL" && n.status !== "DONE").length;
              return (
                <tr key={p.code} className="bg-[var(--surface)]">
                  <td className="rounded-l-lg px-4 py-3">
                    <Link href={`/architecture/${p.code}`} className="flex items-center gap-2 hover:underline">
                      <span className="font-mono text-xs font-semibold text-[var(--accent)]">{p.code}</span>
                      <span className="text-cloud-white">{p.name}</span>
                    </Link>
                  </td>
                  <td className="px-4 py-3"><Badge variant={RAG_VARIANT[rag]}>{RAG_LABEL[rag]}</Badge></td>
                  <td className="px-4 py-3 font-mono text-muted">{nodes.length ? `${percentComplete(nodes)}%` : "—"}</td>
                  <td className="px-4 py-3 font-mono text-muted">{nodes.length}</td>
                  <td className="px-4 py-3 font-mono text-muted">{overdue}</td>
                  <td className="rounded-r-lg px-4 py-3 font-mono text-muted">{criticalOpen}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <PortfolioDeps links={crossLinks} index={index} />
      <BudgetCapacity budgets={budgets} projectIds={projectIds} capacity={capacity} />
    </div>
  );
}
