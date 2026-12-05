import { listPendingApprovals } from "@/lib/services/approval";
import { ApprovalQueue, type ApprovalDTO } from "@/components/approvals/approval-queue";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function ApprovalsPage() {
  const pending = await listPendingApprovals();

  const items: ApprovalDTO[] = pending.map((a) => ({
    id: a.id,
    entityType: a.entityType,
    action: a.action,
    riskLevel: a.riskLevel,
    sourceType: a.sourceType,
    sourceRef: a.sourceRef,
    requestedBy: a.requestedBy?.name ?? "system",
    createdAtISO: a.createdAt.toISOString(),
    snapshot: JSON.parse(a.afterSnapshot) as Record<string, unknown>,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold text-cloud-white">Approval Queue</h1>
        <Badge variant={items.length > 0 ? "warning" : "muted"}>{items.length} pending</Badge>
      </div>
      <p className="text-sm text-muted">
        Proposed changes from PDF/WhatsApp ingestion. Approving applies the change and writes an audit entry
        linked to the source. Rejecting discards it (also audited). HIGH-risk approvals require confirmation.
      </p>
      <ApprovalQueue items={items} />
    </div>
  );
}
