import { prisma } from "@/lib/db";
import { recordAudit } from "@/lib/services/audit";
import { guardDelete, guardBaselineUpdate } from "@/lib/services/governance";
import { milestoneCreateSchema, milestoneUpdateSchema } from "@/lib/validation/schemas";
import { z } from "zod";

export async function listMilestones(opts: { projectId?: string } = {}) {
  return prisma.milestone.findMany({
    where: opts.projectId ? { projectId: opts.projectId } : undefined,
    orderBy: { dueDate: "asc" },
    include: { project: { select: { code: true } } },
  });
}

export async function createMilestone(actorUserId: string, raw: z.input<typeof milestoneCreateSchema>) {
  const data = milestoneCreateSchema.parse(raw);
  const m = await prisma.milestone.create({ data });
  await recordAudit({
    actorUserId,
    action: "CREATE",
    entityType: "Milestone",
    entityId: m.id,
    after: { name: m.name, dueDate: m.dueDate, status: m.status },
  });
  return m;
}

export async function updateMilestone(
  actorUserId: string,
  id: string,
  raw: z.input<typeof milestoneUpdateSchema>,
  opts: { confirmed?: boolean } = {},
) {
  const before = await prisma.milestone.findUniqueOrThrow({ where: { id } });
  // Milestone date change on an approved baseline is HIGH risk (FR-PPM-006).
  guardBaselineUpdate({ isApprovedBaseline: before.isApprovedBaseline, confirmed: opts.confirmed });
  const data = milestoneUpdateSchema.parse(raw);
  const m = await prisma.milestone.update({ where: { id }, data });
  await recordAudit({
    actorUserId,
    action: "UPDATE",
    entityType: "Milestone",
    entityId: id,
    before: { name: before.name, dueDate: before.dueDate, status: before.status },
    after: { name: m.name, dueDate: m.dueDate, status: m.status },
  });
  return m;
}

export async function deleteMilestone(actorUserId: string, id: string, opts: { confirmed?: boolean } = {}) {
  const before = await prisma.milestone.findUniqueOrThrow({ where: { id } });
  const risk = guardDelete({ isApprovedBaseline: before.isApprovedBaseline, confirmed: opts.confirmed });
  await prisma.milestone.delete({ where: { id } });
  await recordAudit({
    actorUserId,
    action: "DELETE",
    entityType: "Milestone",
    entityId: id,
    before: { name: before.name, risk },
  });
}
