import { prisma } from "@/lib/db";
import { recordAudit } from "@/lib/services/audit";
import { guardDelete } from "@/lib/services/governance";
import { raidCreateSchema, raidUpdateSchema } from "@/lib/validation/schemas";
import { z } from "zod";

export async function listRaid(opts: { projectId?: string; type?: string } = {}) {
  return prisma.raidItem.findMany({
    where: {
      ...(opts.projectId ? { projectId: opts.projectId } : {}),
      ...(opts.type ? { type: opts.type } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: { owner: { select: { name: true } }, project: { select: { code: true } } },
  });
}

export async function createRaid(actorUserId: string, raw: z.input<typeof raidCreateSchema>) {
  const data = raidCreateSchema.parse(raw);
  const item = await prisma.raidItem.create({ data });
  await recordAudit({
    actorUserId,
    action: "CREATE",
    entityType: "RaidItem",
    entityId: item.id,
    after: { type: item.type, title: item.title, status: item.status, severity: item.severity },
  });
  return item;
}

export async function updateRaid(actorUserId: string, id: string, raw: z.input<typeof raidUpdateSchema>) {
  const before = await prisma.raidItem.findUniqueOrThrow({ where: { id } });
  const data = raidUpdateSchema.parse(raw);
  const item = await prisma.raidItem.update({ where: { id }, data });
  await recordAudit({
    actorUserId,
    action: "UPDATE",
    entityType: "RaidItem",
    entityId: id,
    before: { status: before.status, severity: before.severity, title: before.title },
    after: { status: item.status, severity: item.severity, title: item.title },
  });
  return item;
}

export async function deleteRaid(actorUserId: string, id: string, opts: { confirmed?: boolean } = {}) {
  const before = await prisma.raidItem.findUniqueOrThrow({ where: { id } });
  // Deleting a CLOSED/ACCEPTED (resolved, effectively approved) item is HIGH risk.
  const resolved = before.status === "CLOSED" || before.status === "ACCEPTED";
  const risk = guardDelete({ isApprovedBaseline: resolved, confirmed: opts.confirmed });
  await prisma.raidItem.delete({ where: { id } });
  await recordAudit({
    actorUserId,
    action: "DELETE",
    entityType: "RaidItem",
    entityId: id,
    before: { type: before.type, title: before.title, status: before.status, risk },
  });
}
