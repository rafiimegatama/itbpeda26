import { prisma } from "@/lib/db";
import { recordAudit } from "@/lib/services/audit";
import { ConfirmationRequiredError } from "@/lib/services/governance";

/**
 * Proposed-change pipeline + Approval Queue (FR-GOV-003/004, FR-DOC-007,
 * FR-WA-006). Ingestion (PDF/WhatsApp) creates PENDING ApprovalRequests; nothing
 * is written to domain records until a human approves. On approve the record is
 * created and an audit entry is written linking the approval + source.
 */

export type ProposalEntity = "Task" | "Milestone" | "RaidItem" | "Decision" | "ActionItem" | "ProjectStatus";

export type CreateProposalInput = {
  entityType: ProposalEntity;
  afterSnapshot: Record<string, unknown>; // must include projectId
  sourceType: "PDF" | "WHATSAPP" | "MANUAL";
  sourceRef?: string | null;
  riskLevel?: "LOW" | "MEDIUM" | "HIGH";
};

export async function createProposal(actorUserId: string, input: CreateProposalInput) {
  if (!input.afterSnapshot.projectId) throw new Error("Proposal requires a target projectId.");
  return prisma.approvalRequest.create({
    data: {
      entityType: input.entityType,
      action: "CREATE",
      riskLevel: input.riskLevel ?? "MEDIUM",
      afterSnapshot: JSON.stringify(input.afterSnapshot),
      sourceType: input.sourceType,
      sourceRef: input.sourceRef ?? null,
      status: "PENDING",
      requestedByUserId: actorUserId,
    },
  });
}

export async function listPendingApprovals() {
  return prisma.approvalRequest.findMany({
    where: { status: { in: ["PENDING", "CHANGES_REQUESTED"] } },
    orderBy: { createdAt: "desc" },
    include: { requestedBy: { select: { name: true } } },
  });
}

export async function listAllApprovals(limit = 100) {
  return prisma.approvalRequest.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { requestedBy: { select: { name: true } }, decidedBy: { select: { name: true } } },
  });
}

function parseDate(v: unknown): Date | undefined {
  if (typeof v !== "string" || !v.trim()) return undefined;
  const d = new Date(v);
  return isNaN(d.getTime()) ? undefined : d;
}

async function applyEntity(entityType: ProposalEntity, snap: Record<string, any>): Promise<string> {
  const projectId = String(snap.projectId);
  switch (entityType) {
    case "Task": {
      const r = await prisma.task.create({
        data: { projectId, title: String(snap.title ?? "Untitled task"), status: snap.status ?? "TODO", dueDate: parseDate(snap.dueDate), sourceType: snap.sourceType ?? "PDF" },
      });
      return r.id;
    }
    case "Milestone": {
      const due = parseDate(snap.dueDate);
      if (!due) throw new Error("Milestone needs a valid due date — edit the proposal before approving.");
      const r = await prisma.milestone.create({
        data: { projectId, name: String(snap.name ?? snap.title ?? "Untitled milestone"), dueDate: due, status: snap.status ?? "PLANNED" },
      });
      return r.id;
    }
    case "RaidItem": {
      const r = await prisma.raidItem.create({
        data: { projectId, type: snap.type ?? "RISK", title: String(snap.title ?? "Untitled"), status: "OPEN", sourceType: snap.sourceType ?? "PDF" },
      });
      return r.id;
    }
    case "Decision": {
      const r = await prisma.decision.create({
        data: { projectId, title: String(snap.title ?? "Untitled decision"), status: "PROPOSED" },
      });
      return r.id;
    }
    case "ActionItem": {
      const r = await prisma.actionItem.create({
        data: { projectId, description: String(snap.description ?? snap.title ?? "Action"), status: "OPEN", sourceType: snap.sourceType ?? "PDF" },
      });
      return r.id;
    }
    case "ProjectStatus": {
      const r = await prisma.projectStatus.create({
        data: { projectId, periodLabel: String(snap.periodLabel ?? "ad-hoc"), health: snap.health ?? "NOT_STARTED", progress: Number(snap.progress ?? 0), summary: String(snap.summary ?? snap.title ?? ""), sourceType: snap.sourceType ?? "PDF" },
      });
      return r.id;
    }
    default:
      throw new Error(`Unsupported proposal entityType: ${entityType}`);
  }
}

/** Approve + apply. `editedPayload` (optional) overrides fields before applying. */
export async function applyProposal(
  actorUserId: string,
  id: string,
  opts: { confirmed?: boolean; editedPayload?: Record<string, unknown> } = {},
) {
  const req = await prisma.approvalRequest.findUniqueOrThrow({ where: { id } });
  if (req.status === "APPLIED") return req;
  // HIGH-risk proposals require explicit confirmation.
  if (req.riskLevel === "HIGH" && !opts.confirmed) {
    throw new ConfirmationRequiredError("approving a HIGH-risk change");
  }

  const snap: Record<string, any> = {
    ...JSON.parse(req.afterSnapshot),
    ...(opts.editedPayload ?? {}),
    sourceType: req.sourceType,
  };

  const entityId = await applyEntity(req.entityType as ProposalEntity, snap);

  const updated = await prisma.approvalRequest.update({
    where: { id },
    data: { status: "APPLIED", entityId, decidedByUserId: actorUserId, decidedAt: new Date() },
  });

  await recordAudit({
    actorUserId,
    action: "CREATE",
    entityType: req.entityType,
    entityId,
    after: snap,
    sourceType: req.sourceType,
    sourceRef: req.sourceRef,
    approvalRequestId: req.id,
  });

  return updated;
}

export async function rejectProposal(actorUserId: string, id: string) {
  const req = await prisma.approvalRequest.findUniqueOrThrow({ where: { id } });
  const updated = await prisma.approvalRequest.update({
    where: { id },
    data: { status: "REJECTED", decidedByUserId: actorUserId, decidedAt: new Date() },
  });
  await recordAudit({
    actorUserId,
    action: "REJECT",
    entityType: req.entityType,
    entityId: req.entityId,
    before: JSON.parse(req.afterSnapshot),
    sourceType: req.sourceType,
    sourceRef: req.sourceRef,
    approvalRequestId: req.id,
  });
  return updated;
}
