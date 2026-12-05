import { listMilestones } from "@/lib/services/milestone";
import { MilestonePanel } from "@/components/workspace/milestone-panel";

export const dynamic = "force-dynamic";

export default async function MilestonesPage() {
  const milestones = await listMilestones({});
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-cloud-white">Milestone Timeline</h1>
      <p className="text-sm text-muted">All milestones across projects. Add or edit inside a project workspace.</p>
      <MilestonePanel
        milestones={milestones.map((m) => ({
          id: m.id,
          name: m.name,
          status: m.status,
          dueDateISO: m.dueDate.toISOString(),
          projectCode: m.project.code,
        }))}
      />
    </div>
  );
}
