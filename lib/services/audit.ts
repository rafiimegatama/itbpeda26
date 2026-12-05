import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";

export type AuditInput = {
  actorUserId: string;
  action: string; // CREATE | UPDATE | DELETE | STATUS_CHANGE | ...
  entityType: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  sourceType?: string; // MANUAL | PDF | WHATSAPP | EXCEL | SYSTEM
  sourceRef?: string | null;
  approvalRequestId?: string | null;
};

/**
 * Append-only audit record (FR-GOV-006). Every MEDIUM/HIGH applied change must
 * call this. Snapshots are stored as JSON strings (not a replacement for the
 * relational entity — DR-004).
 */
export async function recordAudit(input: AuditInput) {
  const entry = await prisma.auditLog.create({
    data: {
      actorUserId: input.actorUserId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      beforeSnapshot: input.before === undefined ? null : JSON.stringify(input.before),
      afterSnapshot: input.after === undefined ? null : JSON.stringify(input.after),
      sourceType: input.sourceType ?? "MANUAL",
      sourceRef: input.sourceRef ?? null,
      approvalRequestId: input.approvalRequestId ?? null,
    },
  });
  logger.info("audit", { action: input.action, entityType: input.entityType, entityId: input.entityId });
  return entry;
}

/** Read recent audit entries (append-only; no edit/delete). */
export async function listAuditLogs(limit = 100) {
  return prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { actor: { select: { name: true } } },
  });
}
