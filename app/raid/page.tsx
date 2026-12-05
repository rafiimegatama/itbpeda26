import { listRaid } from "@/lib/services/raid";
import { RaidPanel } from "@/components/workspace/raid-panel";

export const dynamic = "force-dynamic";

export default async function RaidPage() {
  const items = await listRaid({});
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-cloud-white">RAID Register</h1>
      <p className="text-sm text-muted">Risks, Issues, Assumptions, Dependencies across projects. Add or edit inside a project workspace.</p>
      <RaidPanel
        items={items.map((r) => ({
          id: r.id,
          type: r.type,
          title: r.title,
          severity: r.severity,
          status: r.status,
          ownerName: r.owner?.name ?? null,
          projectCode: r.project.code,
        }))}
        stakeholders={[]}
      />
    </div>
  );
}
