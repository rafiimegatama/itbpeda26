import { prisma } from "@/lib/db";

/**
 * Portfolio aggregation for the Executive Dashboard.
 * KPIs follow docs/UI_UX_SPECIFICATION.md Screen 1 definitions.
 * Only persisted/applied values feed metrics — no fabricated data.
 */

const HEALTH_RANK: Record<string, number> = {
  OFF_TRACK: 5,
  AT_RISK: 4,
  ON_HOLD: 3,
  NOT_STARTED: 2,
  ON_TRACK: 1,
};

export type PortfolioSummary = {
  totalProjects: number;
  totalInitiatives: number;
  aiplInitiatives: number;
  overallHealth: string;
  portfolioProgress: number;
  upcomingMilestones: { id: string; name: string; dueDate: Date; projectCode: string; status: string }[];
  openRisks: number;
  openIssues: number;
  pendingApprovals: number;
  recentUpdates: { id: string; action: string; entityType: string; createdAt: Date; actor: string }[];
};

function rollUpHealth(healths: string[]): string {
  if (healths.length === 0) return "NOT_STARTED";
  let worst = "ON_TRACK";
  for (const h of healths) {
    if ((HEALTH_RANK[h] ?? 0) > (HEALTH_RANK[worst] ?? 0)) worst = h;
  }
  return worst;
}

export async function getPortfolioSummary(): Promise<PortfolioSummary> {
  const now = new Date();
  const horizon = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days

  const [
    projects,
    totalInitiatives,
    aipl,
    upcoming,
    openRisks,
    openIssues,
    pendingApprovals,
    recent,
  ] = await Promise.all([
    prisma.project.findMany({ select: { health: true, progress: true } }),
    prisma.initiative.count(),
    prisma.project.findUnique({ where: { code: "AIPL" }, select: { id: true } }),
    prisma.milestone.findMany({
      where: { dueDate: { gte: now, lte: horizon }, status: { not: "ACHIEVED" } },
      orderBy: { dueDate: "asc" },
      take: 8,
      select: { id: true, name: true, dueDate: true, status: true, project: { select: { code: true } } },
    }),
    prisma.raidItem.count({ where: { type: "RISK", status: { not: "CLOSED" } } }),
    prisma.raidItem.count({ where: { type: "ISSUE", status: { not: "CLOSED" } } }),
    prisma.approvalRequest.count({ where: { status: { in: ["PENDING", "CHANGES_REQUESTED"] } } }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, action: true, entityType: true, createdAt: true, actor: { select: { name: true } } },
    }),
  ]);

  const aiplInitiatives = aipl
    ? await prisma.initiative.count({ where: { projectId: aipl.id } })
    : 0;

  const portfolioProgress =
    projects.length === 0
      ? 0
      : Math.round(projects.reduce((s, p) => s + p.progress, 0) / projects.length);

  return {
    totalProjects: projects.length,
    totalInitiatives,
    aiplInitiatives,
    overallHealth: rollUpHealth(projects.map((p) => p.health)),
    portfolioProgress,
    upcomingMilestones: upcoming.map((m) => ({
      id: m.id,
      name: m.name,
      dueDate: m.dueDate,
      projectCode: m.project.code,
      status: m.status,
    })),
    openRisks,
    openIssues,
    pendingApprovals,
    recentUpdates: recent.map((r) => ({
      id: r.id,
      action: r.action,
      entityType: r.entityType,
      createdAt: r.createdAt,
      actor: r.actor?.name ?? "system",
    })),
  };
}
