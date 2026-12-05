import { listDecisions } from "@/lib/services/decision";
import { DecisionPanel } from "@/components/workspace/decision-panel";

export const dynamic = "force-dynamic";

export default async function DecisionsPage() {
  const decisions = await listDecisions({});
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-cloud-white">Decision Log</h1>
      <p className="text-sm text-muted">All decisions across projects. Add or edit inside a project workspace.</p>
      <DecisionPanel
        decisions={decisions.map((d) => ({
          id: d.id,
          title: d.title,
          status: d.status,
          outcome: d.outcome,
          actionCount: d.actionItems.length,
          projectCode: d.project.code,
        }))}
      />
    </div>
  );
}
