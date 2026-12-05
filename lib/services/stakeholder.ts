import { prisma } from "@/lib/db";
import { recordAudit } from "@/lib/services/audit";
import { guardDelete } from "@/lib/services/governance";
import { stakeholderCreateSchema, assignmentCreateSchema } from "@/lib/validation/schemas";
import { z } from "zod";

export async function listStakeholders() {
  return prisma.stakeholder.findMany({ orderBy: { name: "asc" } });
}

export async function listAssignments(projectId: string) {
  return prisma.projectAssignment.findMany({
    where: { projectId },
    include: { stakeholder: true },
    orderBy: { createdAt: "asc" },
  });
}

export async function createStakeholder(actorUserId: string, raw: z.input<typeof stakeholderCreateSchema>) {
  const data = stakeholderCreateSchema.parse(raw);
  const s = await prisma.stakeholder.create({ data });
  await recordAudit({
    actorUserId,
    action: "CREATE",
    entityType: "Stakeholder",
    entityId: s.id,
    after: { name: s.name, role: s.role },
  });
  return s;
}

export async function assignStakeholder(actorUserId: string, raw: z.input<typeof assignmentCreateSchema>) {
  const data = assignmentCreateSchema.parse(raw);
  const a = await prisma.projectAssignment.create({ data });
  await recordAudit({
    actorUserId,
    action: "CREATE",
    entityType: "ProjectAssignment",
    entityId: a.id,
    after: { projectId: a.projectId, stakeholderId: a.stakeholderId, role: a.assignmentRole, isPrimaryPIC: a.isPrimaryPIC },
  });
  return a;
}

/**
 * Change the primary PIC of a project. Changing ownership/PIC is HIGH risk
 * (requires explicit confirmation).
 */
export async function setPrimaryPIC(
  actorUserId: string,
  assignmentId: string,
  opts: { confirmed?: boolean } = {},
) {
  const a = await prisma.projectAssignment.findUniqueOrThrow({ where: { id: assignmentId } });
  if (!opts.confirmed) {
    // HIGH risk — caller must pass confirmed
    const { ConfirmationRequiredError } = await import("@/lib/services/governance");
    throw new ConfirmationRequiredError("changing the primary PIC/ownership");
  }
  // Demote existing primary, promote this one.
  await prisma.projectAssignment.updateMany({
    where: { projectId: a.projectId, isPrimaryPIC: true },
    data: { isPrimaryPIC: false },
  });
  const updated = await prisma.projectAssignment.update({
    where: { id: assignmentId },
    data: { isPrimaryPIC: true },
  });
  await recordAudit({
    actorUserId,
    action: "UPDATE",
    entityType: "ProjectAssignment",
    entityId: assignmentId,
    after: { isPrimaryPIC: true, projectId: a.projectId, stakeholderId: a.stakeholderId, risk: "HIGH" },
  });
  return updated;
}

export async function removeAssignment(actorUserId: string, assignmentId: string, opts: { confirmed?: boolean } = {}) {
  const a = await prisma.projectAssignment.findUniqueOrThrow({ where: { id: assignmentId } });
  const risk = guardDelete({ isApprovedBaseline: a.isPrimaryPIC, confirmed: opts.confirmed });
  await prisma.projectAssignment.delete({ where: { id: assignmentId } });
  await recordAudit({
    actorUserId,
    action: "DELETE",
    entityType: "ProjectAssignment",
    entityId: assignmentId,
    before: { projectId: a.projectId, stakeholderId: a.stakeholderId, isPrimaryPIC: a.isPrimaryPIC, risk },
  });
}
