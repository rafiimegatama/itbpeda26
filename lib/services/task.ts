import { prisma } from "@/lib/db";
import { recordAudit } from "@/lib/services/audit";
import { guardDelete, guardBaselineUpdate } from "@/lib/services/governance";
import { taskCreateSchema, taskUpdateSchema } from "@/lib/validation/schemas";
import { z } from "zod";

export async function listTasks(opts: { projectId?: string } = {}) {
  return prisma.task.findMany({
    where: opts.projectId ? { projectId: opts.projectId } : undefined,
    orderBy: { createdAt: "desc" },
    include: {
      owner: { select: { name: true } },
      project: { select: { code: true } },
      dependsOn: { select: { title: true } },
    },
  });
}

export async function createTask(actorUserId: string, raw: z.input<typeof taskCreateSchema>) {
  const data = taskCreateSchema.parse(raw);
  const task = await prisma.task.create({ data });
  await recordAudit({
    actorUserId,
    action: "CREATE",
    entityType: "Task",
    entityId: task.id,
    after: { title: task.title, status: task.status, projectId: task.projectId },
  });
  return task;
}

export async function updateTask(
  actorUserId: string,
  id: string,
  raw: z.input<typeof taskUpdateSchema>,
  opts: { confirmed?: boolean } = {},
) {
  const before = await prisma.task.findUniqueOrThrow({ where: { id } });
  guardBaselineUpdate({ isApprovedBaseline: before.isApprovedBaseline, confirmed: opts.confirmed });
  const data = taskUpdateSchema.parse(raw);
  const task = await prisma.task.update({ where: { id }, data });
  await recordAudit({
    actorUserId,
    action: "UPDATE",
    entityType: "Task",
    entityId: id,
    before: { status: before.status, title: before.title, dueDate: before.dueDate },
    after: { status: task.status, title: task.title, dueDate: task.dueDate },
  });
  return task;
}

export async function deleteTask(actorUserId: string, id: string, opts: { confirmed?: boolean } = {}) {
  const before = await prisma.task.findUniqueOrThrow({ where: { id } });
  const referenceCount = await prisma.task.count({ where: { dependsOnTaskId: id } });
  const risk = guardDelete({
    isApprovedBaseline: before.isApprovedBaseline,
    referenceCount,
    confirmed: opts.confirmed,
  });
  await prisma.task.delete({ where: { id } });
  await recordAudit({
    actorUserId,
    action: "DELETE",
    entityType: "Task",
    entityId: id,
    before: { title: before.title, status: before.status, risk },
  });
}
