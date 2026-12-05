import { prisma } from "@/lib/db";
import { recordAudit } from "@/lib/services/audit";
import { guardDelete, guardBaselineUpdate } from "@/lib/services/governance";
import { decisionCreateSchema, decisionUpdateSchema } from "@/lib/validation/schemas";
import { z } from "zod";

export async function listDecisions(opts: { projectId?: string } = {}) {
  return prisma.decision.findMany({
    where: opts.projectId ? { projectId: opts.projectId } : undefined,
    orderBy: { createdAt: "desc" },
    include: {
      project: { select: { code: true } },
      decidedBy: { select: { name: true } },
      actionItems: { select: { id: true, description: true, status: true } },
    },
  });
}

/** A decision in APPROVED status is treated as an approved baseline. */
function isApprovedDecision(status: string, isApprovedBaseline: boolean) {
  return isApprovedBaseline || status === "APPROVED";
}

export async function createDecision(actorUserId: string, raw: z.input<typeof decisionCreateSchema>) {
  const data = decisionCreateSchema.parse(raw);
  const d = await prisma.decision.create({ data });
  await recordAudit({
    actorUserId,
    action: "CREATE",
    entityType: "Decision",
    entityId: d.id,
    after: { title: d.title, status: d.status },
  });
  return d;
}

export async function updateDecision(
  actorUserId: string,
  id: string,
  raw: z.input<typeof decisionUpdateSchema>,
  opts: { confirmed?: boolean } = {},
) {
  const before = await prisma.decision.findUniqueOrThrow({ where: { id } });
  guardBaselineUpdate({
    isApprovedBaseline: isApprovedDecision(before.status, before.isApprovedBaseline),
    confirmed: opts.confirmed,
  });
  const data = decisionUpdateSchema.parse(raw);
  const d = await prisma.decision.update({ where: { id }, data });
  await recordAudit({
    actorUserId,
    action: "UPDATE",
    entityType: "Decision",
    entityId: id,
    before: { title: before.title, status: before.status, outcome: before.outcome },
    after: { title: d.title, status: d.status, outcome: d.outcome },
  });
  return d;
}

export async function deleteDecision(actorUserId: string, id: string, opts: { confirmed?: boolean } = {}) {
  const before = await prisma.decision.findUniqueOrThrow({ where: { id } });
  const refs = await prisma.actionItem.count({ where: { decisionId: id } });
  const risk = guardDelete({
    isApprovedBaseline: isApprovedDecision(before.status, before.isApprovedBaseline),
    referenceCount: refs,
    confirmed: opts.confirmed,
  });
  await prisma.decision.delete({ where: { id } });
  await recordAudit({
    actorUserId,
    action: "DELETE",
    entityType: "Decision",
    entityId: id,
    before: { title: before.title, status: before.status, risk },
  });
}
