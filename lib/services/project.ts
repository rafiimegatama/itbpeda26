import { prisma } from "@/lib/db";
import { recordAudit } from "@/lib/services/audit";
import { guardBaselineUpdate } from "@/lib/services/governance";
import { healthUpdateSchema } from "@/lib/validation/schemas";
import { z } from "zod";

/** Project list + detail queries. Returns DTOs (no raw Prisma models leaked). */

export type ProjectListItem = {
  code: string;
  name: string;
  health: string;
  progress: number;
  initiativeCount: number;
  openRaid: number;
  nextMilestone: { name: string; dueDate: Date } | null;
};

export async function listProjects(): Promise<ProjectListItem[]> {
  const now = new Date();
  const projects = await prisma.project.findMany({ orderBy: { code: "asc" } });

  const items = await Promise.all(
    projects.map(async (p) => {
      const [initiativeCount, openRaid, nextMs] = await Promise.all([
        prisma.initiative.count({ where: { projectId: p.id } }),
        prisma.raidItem.count({ where: { projectId: p.id, status: { not: "CLOSED" } } }),
        prisma.milestone.findFirst({
          where: { projectId: p.id, dueDate: { gte: now }, status: { not: "ACHIEVED" } },
          orderBy: { dueDate: "asc" },
          select: { name: true, dueDate: true },
        }),
      ]);
      return {
        code: p.code,
        name: p.name,
        health: p.health,
        progress: p.progress,
        initiativeCount,
        openRaid,
        nextMilestone: nextMs,
      };
    }),
  );

  return items;
}

export type InitiativeListItem = {
  code: string;
  name: string | null;
  status: string;
  progress: number;
  dataConfidence: string;
};

export type ProjectDetail = {
  code: string;
  name: string;
  description: string | null;
  health: string;
  progress: number;
  initiatives: InitiativeListItem[];
  counts: { tasks: number; milestones: number; raid: number; decisions: number };
};

export async function getProjectByCode(code: string): Promise<ProjectDetail | null> {
  const p = await prisma.project.findUnique({ where: { code } });
  if (!p) return null;

  const [initiatives, tasks, milestones, raid, decisions] = await Promise.all([
    prisma.initiative.findMany({
      where: { projectId: p.id },
      orderBy: { code: "asc" },
      select: { code: true, name: true, status: true, progress: true, dataConfidence: true },
    }),
    prisma.task.count({ where: { projectId: p.id } }),
    prisma.milestone.count({ where: { projectId: p.id } }),
    prisma.raidItem.count({ where: { projectId: p.id } }),
    prisma.decision.count({ where: { projectId: p.id } }),
  ]);

  return {
    code: p.code,
    name: p.name,
    description: p.description,
    health: p.health,
    progress: p.progress,
    initiatives,
    counts: { tasks, milestones, raid, decisions },
  };
}

/** Project health + progress indicator (MEDIUM; HIGH if approved baseline). */
export async function updateProjectHealth(
  actorUserId: string,
  code: string,
  raw: z.input<typeof healthUpdateSchema>,
  opts: { confirmed?: boolean } = {},
) {
  const before = await prisma.project.findUniqueOrThrow({ where: { code } });
  guardBaselineUpdate({ isApprovedBaseline: before.isApprovedBaseline, confirmed: opts.confirmed });
  const data = healthUpdateSchema.parse(raw);
  const p = await prisma.project.update({ where: { code }, data });
  await recordAudit({
    actorUserId,
    action: "UPDATE",
    entityType: "Project",
    entityId: p.id,
    before: { health: before.health, progress: before.progress },
    after: { health: p.health, progress: p.progress },
  });
  return p;
}

export async function getProjectIdByCode(code: string): Promise<string | null> {
  const p = await prisma.project.findUnique({ where: { code }, select: { id: true } });
  return p?.id ?? null;
}
