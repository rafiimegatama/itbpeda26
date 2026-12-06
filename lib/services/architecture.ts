import { prisma } from "@/lib/db";
import { recordAudit } from "@/lib/services/audit";
import {
  ConfirmationRequiredError,
  ReasonRequiredError,
  EditConflictError,
  guardDelete,
} from "@/lib/services/governance";
import {
  archNodeCreateSchema,
  archNodeUpdateSchema,
  archMoveSchema,
  archRelationshipSchema,
  archRaidSchema,
  projectBudgetSchema,
} from "@/lib/validation/schemas";
import {
  dateKey,
  subtreeIds,
  wouldCreateCycle,
  percentComplete,
  needsAction,
  jakartaToday,
  CRIT_LABEL,
  STATUS_LABEL,
  type ArchNodeLike,
} from "@/lib/domain/architecture";
import { archRelationshipUpdateSchema } from "@/lib/validation/schemas";
import { planImport, toCsv, CSV_COLUMNS, type ExistingNode, type NormalizeResult } from "@/lib/domain/architecture-csv";
import { z } from "zod";

const ARCH_ENTITIES = ["ArchitectureNode", "ArchitectureRelationship", "RaidItem", "ProjectBudget"];

async function projectCodeOf(projectId: string | null): Promise<string> {
  if (!projectId) return "";
  const p = await prisma.project.findUnique({ where: { id: projectId }, select: { code: true } });
  return p?.code ?? "";
}

function checkConflict(current: Date, expected?: string) {
  if (expected && current.toISOString() !== expected) throw new EditConflictError();
}

// --- Queries (DTOs) ---------------------------------------------------------
export async function getProjectScope(projectCode: string) {
  const project = await prisma.project.findUnique({ where: { code: projectCode } });
  if (!project) return null;
  const nodes = await prisma.architectureNode.findMany({
    where: { scopeType: "PROJECT", projectId: project.id },
    include: { owner: { select: { id: true, name: true } } },
    orderBy: { createdAt: "asc" },
  });
  const nodeIds = nodes.map((n) => n.id);
  const relationships = await prisma.architectureRelationship.findMany({
    where: { OR: [{ sourceNodeId: { in: nodeIds } }, { targetNodeId: { in: nodeIds } }] },
  });
  const raid = await prisma.raidItem.findMany({ where: { archNodeId: { in: nodeIds } } });
  const stakeholders = await prisma.stakeholder.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return {
    project: { id: project.id, code: project.code, name: project.name },
    nodes: nodes.map((n) => ({
      id: n.id,
      parentId: n.parentId,
      label: n.label,
      category: n.category,
      status: n.status,
      criticality: n.criticality,
      ownerStakeholderId: n.ownerStakeholderId,
      ownerName: n.owner?.name ?? null,
      targetDate: n.targetDate ? n.targetDate.toISOString() : null,
      baselineDate: n.baselineDate ? n.baselineDate.toISOString() : null,
      progress: n.progress,
      description: n.description,
      dataConfidence: n.dataConfidence,
      positionX: n.positionX,
      positionY: n.positionY,
      isPinned: n.isPinned,
      updatedAt: n.updatedAt.toISOString(),
    })),
    relationships: relationships.map((r) => ({ id: r.id, sourceNodeId: r.sourceNodeId, targetNodeId: r.targetNodeId, type: r.type, label: r.label, state: r.state, lineStyle: r.lineStyle })),
    raid: raid.map((r) => ({ id: r.id, archNodeId: r.archNodeId, type: r.type, title: r.title, mitigation: r.mitigation, status: r.status, dueDate: r.dueDate ? r.dueDate.toISOString() : null })),
    stakeholders,
  };
}

export type ProjectKpis = { total: number; criticalOpen: number; atRisk: number; pctComplete: number; needsAction: number };

/**
 * KPIs computed on the server from the project's real surrounding nodes — the
 * single source the Map header, List, Matrix, Roadmap and RAID all agree with.
 * Formulas:
 *   total        = number of surrounding nodes
 *   criticalOpen = criticality === CRITICAL AND status !== DONE
 *   atRisk       = status === AT_RISK
 *   pctComplete  = round(done / total * 100)  (count of DONE over total)
 *   needsAction  = overdue OR (not done, Critical/High, missing PIC or target)
 */
export async function getProjectKpis(projectCode: string): Promise<ProjectKpis> {
  const project = await prisma.project.findUnique({ where: { code: projectCode } });
  if (!project) return { total: 0, criticalOpen: 0, atRisk: 0, pctComplete: 0, needsAction: 0 };
  const nodes = await prisma.architectureNode.findMany({
    where: { scopeType: "PROJECT", projectId: project.id },
    select: { id: true, projectId: true, parentId: true, status: true, criticality: true, ownerStakeholderId: true, targetDate: true },
  });
  const like = nodes.map(toNodeLike);
  const today = jakartaToday();
  return {
    total: like.length,
    criticalOpen: like.filter((n) => n.criticality === "CRITICAL" && n.status !== "DONE").length,
    atRisk: like.filter((n) => n.status === "AT_RISK").length,
    pctComplete: percentComplete(like),
    needsAction: like.filter((n) => needsAction(n, today)).length,
  };
}

/** All relationships across the whole workspace (for cross-project impact). */
export async function getAllRelationships() {
  const rels = await prisma.architectureRelationship.findMany({ select: { sourceNodeId: true, targetNodeId: true } });
  return rels;
}

/** Lightweight global node index for cross-project search + impact labels. */
export async function listGlobalNodeIndex() {
  const nodes = await prisma.architectureNode.findMany({
    where: { scopeType: "PROJECT" },
    select: { id: true, label: true, project: { select: { code: true } } },
  });
  return nodes.map((n) => ({ id: n.id, label: n.label, projectCode: n.project?.code ?? "" }));
}

export async function portfolioSummary() {
  const projects = await prisma.project.findMany({ orderBy: { code: "asc" } });
  const out = [];
  for (const p of projects) {
    const nodes = await prisma.architectureNode.findMany({
      where: { scopeType: "PROJECT", projectId: p.id },
      select: { status: true, criticality: true, targetDate: true, ownerStakeholderId: true, id: true, parentId: true, projectId: true },
    });
    out.push({ code: p.code, name: p.name, nodes: nodes.map(toNodeLike) });
  }
  return out;
}

function toNodeLike(n: { id: string; projectId: string | null; parentId: string | null; status: string | null; criticality: string | null; ownerStakeholderId: string | null; targetDate: Date | null }): ArchNodeLike {
  return { id: n.id, projectId: n.projectId, parentId: n.parentId, status: n.status, criticality: n.criticality, ownerStakeholderId: n.ownerStakeholderId, targetDate: n.targetDate ? n.targetDate.toISOString() : null };
}

export async function historyForProject(projectCode: string, limit = 150) {
  const logs = await prisma.auditLog.findMany({
    where: { entityType: { in: ARCH_ENTITIES } },
    orderBy: { createdAt: "desc" },
    take: 500,
    include: { actor: { select: { name: true } } },
  });
  return logs
    .map((l) => {
      let snap: Record<string, unknown> = {};
      try { snap = { ...(l.beforeSnapshot ? JSON.parse(l.beforeSnapshot) : {}), ...(l.afterSnapshot ? JSON.parse(l.afterSnapshot) : {}) }; } catch { /* ignore */ }
      return { id: l.id, action: l.action, entityType: l.entityType, actor: l.actor?.name ?? "system", createdAt: l.createdAt.toISOString(), projectCode: String(snap.projectCode ?? ""), reason: String(snap.reason ?? ""), snap };
    })
    .filter((l) => l.projectCode === projectCode)
    .slice(0, limit);
}

/** Export a project's surrounding as CSV (formula-injection safe via toCsv). */
export async function exportCsv(projectCode: string): Promise<string> {
  const project = await prisma.project.findUniqueOrThrow({ where: { code: projectCode } });
  const nodes = await prisma.architectureNode.findMany({
    where: { scopeType: "PROJECT", projectId: project.id },
    include: { owner: { select: { name: true } } },
    orderBy: { createdAt: "asc" },
  });
  const nodeIds = nodes.map((n) => n.id);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const rels = await prisma.architectureRelationship.findMany({ where: { sourceNodeId: { in: nodeIds }, type: "DEPENDENCY" } });
  const depsBySource = new Map<string, string[]>();
  for (const r of rels) {
    const target = byId.get(r.targetNodeId);
    if (!target) continue; // skip cross-project targets (label unknown in this scope)
    const arr = depsBySource.get(r.sourceNodeId) ?? [];
    arr.push(target.label);
    depsBySource.set(r.sourceNodeId, arr);
  }
  const rows: unknown[][] = [[...CSV_COLUMNS]];
  for (const n of nodes) {
    rows.push([
      n.label,
      n.parentId ? byId.get(n.parentId)?.label ?? "" : "",
      n.criticality ? CRIT_LABEL[n.criticality] ?? "" : "",
      n.status ? STATUS_LABEL[n.status] ?? "" : "",
      dateKey(n.targetDate) ?? "",
      n.owner?.name ?? "",
      n.description ?? "",
      (depsBySource.get(n.id) ?? []).join("|"),
    ]);
  }
  return toCsv(rows);
}

// --- Cross-project dependencies + report ------------------------------------
export async function listCrossProjectLinks() {
  const rels = await prisma.architectureRelationship.findMany({
    include: {
      sourceNode: { select: { label: true, project: { select: { code: true } } } },
      targetNode: { select: { label: true, project: { select: { code: true } } } },
    },
  });
  return rels
    .filter((r) => r.sourceNode.project?.code && r.targetNode.project?.code && r.sourceNode.project.code !== r.targetNode.project.code)
    .map((r) => ({
      id: r.id,
      source: { label: r.sourceNode.label, projectCode: r.sourceNode.project!.code },
      target: { label: r.targetNode.label, projectCode: r.targetNode.project!.code },
    }));
}

export async function listBudgets() {
  const projects = await prisma.project.findMany({ orderBy: { code: "asc" }, include: { budget: true } });
  return projects.map((p) => {
    const planned = p.budget?.plannedAmount ?? null;
    const actual = p.budget?.actualAmount ?? null;
    const usedPct = planned ? Math.round(((actual ?? 0) / planned) * 100) : null;
    return { code: p.code, name: p.name, planned, actual, usedPct, dataConfidence: p.budget?.dataConfidence ?? "PLACEHOLDER" };
  });
}

/** Open items per PIC across all projects; >8 open = high load. */
export async function getCapacity() {
  const nodes = await prisma.architectureNode.findMany({
    where: { scopeType: "PROJECT", status: { not: "DONE" }, ownerStakeholderId: { not: null } },
    include: { owner: { select: { name: true } } },
  });
  const map = new Map<string, { pic: string; open: number; critical: number }>();
  for (const n of nodes) {
    const key = n.owner?.name ?? "—";
    const row = map.get(key) ?? { pic: key, open: 0, critical: 0 };
    row.open++;
    if (n.criticality === "CRITICAL") row.critical++;
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => b.open - a.open).map((r) => ({ ...r, highLoad: r.open > 8 }));
}

export type ReportData = {
  generatedAt: string;
  projects: { code: string; name: string; rag: string; pct: number; overdue: number; criticalOpen: number; budgetUsedPct: number | null }[];
  topRisks: { label: string; projectCode: string; criticality: string; condition: string; owner: string }[];
  decisionsNeeded: string[];
};

export async function getReportData(): Promise<ReportData> {
  const { projectRag, percentComplete, isOverdue, topRisks, jakartaToday, RAG_LABEL } = await import("@/lib/domain/architecture");
  const today = jakartaToday();
  const projects = await prisma.project.findMany({ orderBy: { code: "asc" } });

  const projRows: ReportData["projects"] = [];
  const riskEntries: Parameters<typeof topRisks>[0] = [];
  const asks: string[] = [];

  for (const p of projects) {
    const nodes = await prisma.architectureNode.findMany({
      where: { scopeType: "PROJECT", projectId: p.id },
      include: { owner: { select: { name: true } }, raidItems: { select: { type: true, status: true, mitigation: true } } },
    });
    const like = nodes.map((n) => ({ id: n.id, parentId: n.parentId, status: n.status, criticality: n.criticality, ownerStakeholderId: n.ownerStakeholderId, targetDate: n.targetDate ? n.targetDate.toISOString() : null }));
    const budget = await prisma.projectBudget.findUnique({ where: { projectId: p.id } });
    const budgetUsedPct = budget && budget.plannedAmount ? Math.round(((budget.actualAmount ?? 0) / budget.plannedAmount) * 100) : null;
    projRows.push({
      code: p.code, name: p.name, rag: RAG_LABEL[projectRag(like, today)], pct: percentComplete(like),
      overdue: like.filter((n) => isOverdue(n, today)).length,
      criticalOpen: like.filter((n) => n.criticality === "CRITICAL" && n.status !== "DONE").length,
      budgetUsedPct,
    });

    for (const n of nodes) {
      const openRI = n.raidItems.some((r) => (r.type === "RISK" || r.type === "ISSUE") && r.status !== "CLOSED" && r.status !== "ACCEPTED");
      riskEntries.push({ node: { id: n.id, parentId: n.parentId, status: n.status, criticality: n.criticality, ownerStakeholderId: n.ownerStakeholderId, targetDate: n.targetDate ? n.targetDate.toISOString() : null, label: n.label }, projectCode: p.code, hasOpenRiskOrIssue: openRI });
    }

    const gaps = nodes.filter((n) => n.status !== "DONE" && (n.criticality === "CRITICAL" || n.criticality === "HIGH") && (!n.ownerStakeholderId || !n.targetDate)).length;
    const unmitigated = nodes.reduce((a, n) => a + n.raidItems.filter((r) => (r.type === "RISK" || r.type === "ISSUE") && r.status !== "CLOSED" && r.status !== "ACCEPTED" && !r.mitigation).length, 0);
    if (gaps) asks.push(`${p.name}: assign PIC/target for ${gaps} Critical/High item(s)`);
    if (unmitigated) asks.push(`${p.name}: ${unmitigated} risk/issue without mitigation`);
  }

  const ownerMap = new Map<string, string>();
  const allNodes = await prisma.architectureNode.findMany({ where: { scopeType: "PROJECT" }, include: { owner: { select: { name: true } } } });
  for (const nn of allNodes) ownerMap.set(nn.id, nn.owner?.name ?? "Belum diisi");
  const risksResolved = topRisks(riskEntries, today).map((e) => ({
    label: e.node.label, projectCode: e.projectCode, criticality: e.node.criticality ?? "—",
    condition: [e.node.status === "AT_RISK" ? "At Risk" : "", isOverdue(e.node, today) ? "Overdue" : "", e.hasOpenRiskOrIssue ? "Open risk/issue" : ""].filter(Boolean).join(" · ") || "—",
    owner: ownerMap.get(e.node.id) ?? "Belum diisi",
  }));

  return { generatedAt: today, projects: projRows, topRisks: risksResolved, decisionsNeeded: asks };
}

// --- Mutations --------------------------------------------------------------
export async function createNode(actorUserId: string, raw: z.input<typeof archNodeCreateSchema>) {
  const data = archNodeCreateSchema.parse(raw);
  const code = await projectCodeOf(data.projectId);
  const node = await prisma.architectureNode.create({
    data: {
      scopeType: "PROJECT",
      projectId: data.projectId,
      parentId: data.parentId ?? null,
      label: data.label,
      category: data.category,
      criticality: data.criticality ?? null,
      status: data.status ?? null,
      ownerStakeholderId: data.ownerStakeholderId ?? null,
      targetDate: data.targetDate ? new Date(data.targetDate) : null,
      baselineDate: data.targetDate ? new Date(data.targetDate) : null,
      progress: data.progress ?? null,
      description: data.description ?? null,
      dataConfidence: data.dataConfidence,
    },
  });
  await recordAudit({ actorUserId, action: "CREATE", entityType: "ArchitectureNode", entityId: node.id, after: { projectCode: code, label: node.label } });
  return node;
}

export async function updateNode(
  actorUserId: string,
  id: string,
  raw: z.input<typeof archNodeUpdateSchema>,
  opts: { reason?: string; confirmed?: boolean; expectedUpdatedAt?: string } = {},
) {
  const before = await prisma.architectureNode.findUniqueOrThrow({ where: { id } });
  checkConflict(before.updatedAt, opts.expectedUpdatedAt);
  const data = archNodeUpdateSchema.parse(raw);
  const code = await projectCodeOf(before.projectId);

  const changes: Record<string, unknown> = {};
  let needsReason: string | null = null;
  let high = false;

  for (const f of ["label", "category", "status", "description", "dataConfidence", "progress"] as const) {
    if (data[f] !== undefined && (data[f] ?? null) !== (before[f] ?? null)) changes[f] = data[f];
  }
  if (data.criticality !== undefined && (data.criticality ?? null) !== (before.criticality ?? null)) {
    changes.criticality = data.criticality ?? null;
    if (before.criticality) needsReason = "criticality";
  }
  if (data.targetDate !== undefined) {
    const oldKey = dateKey(before.targetDate);
    if ((data.targetDate ?? null) !== oldKey) {
      changes.targetDate = data.targetDate ? new Date(data.targetDate) : null;
      if (oldKey) needsReason = "target date";
      if (!before.baselineDate && data.targetDate) changes.baselineDate = new Date(data.targetDate);
    }
  }
  if (data.baselineDate !== undefined && (data.baselineDate ?? null) !== dateKey(before.baselineDate)) {
    changes.baselineDate = data.baselineDate ? new Date(data.baselineDate) : null;
    high = true;
  }
  if (data.ownerStakeholderId !== undefined && (data.ownerStakeholderId || null) !== (before.ownerStakeholderId || null)) {
    changes.ownerStakeholderId = data.ownerStakeholderId || null;
    if (before.ownerStakeholderId) { high = true; needsReason = "PIC"; }
  }

  if (Object.keys(changes).length === 0) return before;
  if (needsReason && !opts.reason?.trim()) throw new ReasonRequiredError(needsReason);
  if (high && !opts.confirmed) throw new ConfirmationRequiredError("a HIGH-risk change (PIC/baseline)");

  const node = await prisma.architectureNode.update({ where: { id }, data: changes });
  await recordAudit({
    actorUserId,
    action: "UPDATE",
    entityType: "ArchitectureNode",
    entityId: id,
    before: { projectCode: code, label: before.label, criticality: before.criticality, status: before.status, ownerStakeholderId: before.ownerStakeholderId, targetDate: dateKey(before.targetDate) },
    after: { projectCode: code, reason: opts.reason ?? "", ...changes },
  });
  return node;
}

/** Position-only move. NOT a data change → no audit, no governance. */
export async function moveNode(_actorUserId: string, id: string, raw: z.input<typeof archMoveSchema>) {
  const data = archMoveSchema.parse(raw);
  return prisma.architectureNode.update({
    where: { id },
    data: { positionX: data.positionX, positionY: data.positionY, ...(data.isPinned !== undefined ? { isPinned: data.isPinned } : {}) },
  });
}

export async function reparentNode(
  actorUserId: string,
  id: string,
  newParentId: string | null,
  opts: { expectedUpdatedAt?: string } = {},
) {
  const before = await prisma.architectureNode.findUniqueOrThrow({ where: { id } });
  checkConflict(before.updatedAt, opts.expectedUpdatedAt);
  const code = await projectCodeOf(before.projectId);
  if (newParentId) {
    const parent = await prisma.architectureNode.findUniqueOrThrow({ where: { id: newParentId } });
    if (parent.projectId !== before.projectId) throw new Error("Cannot move a node to a different project.");
    const projectNodes = await prisma.architectureNode.findMany({ where: { projectId: before.projectId }, select: { id: true, parentId: true } });
    if (wouldCreateCycle(id, newParentId, projectNodes)) throw new Error("That move would create a cycle.");
  }
  const node = await prisma.architectureNode.update({ where: { id }, data: { parentId: newParentId } });
  await recordAudit({ actorUserId, action: "REPARENT", entityType: "ArchitectureNode", entityId: id, before: { projectCode: code, parentId: before.parentId }, after: { projectCode: code, parentId: newParentId } });
  return node;
}

export async function deleteNode(actorUserId: string, id: string, opts: { confirmed?: boolean } = {}) {
  const before = await prisma.architectureNode.findUniqueOrThrow({ where: { id } });
  const code = await projectCodeOf(before.projectId);
  const projectNodes = await prisma.architectureNode.findMany({ where: { projectId: before.projectId }, select: { id: true, parentId: true } });
  const ids = subtreeIds(id, projectNodes);
  const [relCount, raidCount] = await Promise.all([
    prisma.architectureRelationship.count({ where: { OR: [{ sourceNodeId: { in: ids } }, { targetNodeId: { in: ids } }] } }),
    prisma.raidItem.count({ where: { archNodeId: { in: ids } } }),
  ]);
  const referenceCount = (ids.length - 1) + relCount + raidCount; // children + relationships + raid
  guardDelete({ referenceCount, confirmed: opts.confirmed });

  await prisma.$transaction(async (tx) => {
    await tx.architectureRelationship.deleteMany({ where: { OR: [{ sourceNodeId: { in: ids } }, { targetNodeId: { in: ids } }] } });
    await tx.raidItem.deleteMany({ where: { archNodeId: { in: ids } } });
    // delete leaves-first to satisfy the self FK
    const order = [...ids].reverse();
    for (const nid of order) await tx.architectureNode.delete({ where: { id: nid } });
  });
  await recordAudit({ actorUserId, action: "DELETE", entityType: "ArchitectureNode", entityId: id, before: { projectCode: code, label: before.label, removedCount: ids.length } });
}

export async function addRelationship(actorUserId: string, raw: z.input<typeof archRelationshipSchema>) {
  const data = archRelationshipSchema.parse(raw);
  if (data.sourceNodeId === data.targetNodeId) throw new Error("A relationship cannot link a node to itself.");
  const [src, tgt] = await Promise.all([
    prisma.architectureNode.findUniqueOrThrow({ where: { id: data.sourceNodeId } }),
    prisma.architectureNode.findUniqueOrThrow({ where: { id: data.targetNodeId } }),
  ]);
  const dup = await prisma.architectureRelationship.findFirst({ where: { sourceNodeId: data.sourceNodeId, targetNodeId: data.targetNodeId, type: data.type } });
  if (dup) throw new Error("That relationship already exists.");
  const code = await projectCodeOf(src.projectId);
  const rel = await prisma.architectureRelationship.create({
    data: { sourceNodeId: data.sourceNodeId, targetNodeId: data.targetNodeId, type: data.type, label: data.label ?? null, lineStyle: data.lineStyle ?? null, state: data.state, createdByUserId: actorUserId },
  });
  await recordAudit({ actorUserId, action: "CREATE", entityType: "ArchitectureRelationship", entityId: rel.id, after: { projectCode: code, source: src.label, target: tgt.label, type: data.type } });
  return rel;
}

/** Change an existing link's type / label / line style / state. */
export async function updateRelationship(actorUserId: string, id: string, raw: z.input<typeof archRelationshipUpdateSchema>) {
  const data = archRelationshipUpdateSchema.parse(raw);
  const before = await prisma.architectureRelationship.findUniqueOrThrow({ where: { id }, include: { sourceNode: true } });
  if (data.type && data.type !== before.type) {
    const dup = await prisma.architectureRelationship.findFirst({ where: { sourceNodeId: before.sourceNodeId, targetNodeId: before.targetNodeId, type: data.type } });
    if (dup) throw new Error("A link of that type already exists between these nodes.");
  }
  const code = await projectCodeOf(before.sourceNode.projectId);
  const changes: Record<string, unknown> = {};
  for (const f of ["type", "label", "lineStyle", "state"] as const) {
    if (data[f] !== undefined && (data[f] ?? null) !== (before[f] ?? null)) changes[f] = data[f] ?? null;
  }
  if (Object.keys(changes).length === 0) return before;
  const rel = await prisma.architectureRelationship.update({ where: { id }, data: changes });
  await recordAudit({ actorUserId, action: "UPDATE", entityType: "ArchitectureRelationship", entityId: id, before: { projectCode: code, type: before.type, state: before.state, label: before.label }, after: { projectCode: code, ...changes } });
  return rel;
}

export async function removeRelationship(actorUserId: string, id: string) {
  const rel = await prisma.architectureRelationship.findUniqueOrThrow({ where: { id }, include: { sourceNode: true } });
  const code = await projectCodeOf(rel.sourceNode.projectId);
  await prisma.architectureRelationship.delete({ where: { id } });
  await recordAudit({ actorUserId, action: "DELETE", entityType: "ArchitectureRelationship", entityId: id, before: { projectCode: code, sourceNodeId: rel.sourceNodeId, targetNodeId: rel.targetNodeId } });
}

export async function addRaid(actorUserId: string, raw: z.input<typeof archRaidSchema>) {
  const data = archRaidSchema.parse(raw);
  const code = await projectCodeOf(data.projectId);
  const r = await prisma.raidItem.create({
    data: { projectId: data.projectId, archNodeId: data.archNodeId, type: data.type, title: data.title, mitigation: data.mitigation ?? null, dueDate: data.dueDate ? new Date(data.dueDate) : null, status: "OPEN", sourceType: "MANUAL" },
  });
  await recordAudit({ actorUserId, action: "CREATE", entityType: "RaidItem", entityId: r.id, after: { projectCode: code, type: r.type, title: r.title } });
  return r;
}

export async function toggleRaid(actorUserId: string, id: string) {
  const before = await prisma.raidItem.findUniqueOrThrow({ where: { id } });
  const open = !(before.status === "CLOSED" || before.status === "ACCEPTED");
  const next = open ? "CLOSED" : "OPEN";
  const code = await projectCodeOf(before.projectId);
  const r = await prisma.raidItem.update({ where: { id }, data: { status: next } });
  await recordAudit({ actorUserId, action: "UPDATE", entityType: "RaidItem", entityId: id, before: { projectCode: code, status: before.status }, after: { projectCode: code, status: next } });
  return r;
}

export async function upsertBudget(actorUserId: string, raw: z.input<typeof projectBudgetSchema>) {
  const data = projectBudgetSchema.parse(raw);
  const code = await projectCodeOf(data.projectId);
  const before = await prisma.projectBudget.findUnique({ where: { projectId: data.projectId } });
  const b = await prisma.projectBudget.upsert({
    where: { projectId: data.projectId },
    update: { plannedAmount: data.plannedAmount ?? null, actualAmount: data.actualAmount ?? null, dataConfidence: data.dataConfidence },
    create: { projectId: data.projectId, plannedAmount: data.plannedAmount ?? null, actualAmount: data.actualAmount ?? null, dataConfidence: data.dataConfidence },
  });
  await recordAudit({ actorUserId, action: before ? "UPDATE" : "CREATE", entityType: "ProjectBudget", entityId: b.id, before: before ? { projectCode: code, planned: before.plannedAmount, actual: before.actualAmount } : undefined, after: { projectCode: code, planned: b.plannedAmount, actual: b.actualAmount } });
  return b;
}

// --- CSV import (transactional) --------------------------------------------
export async function applyImportPlan(
  actorUserId: string,
  projectCode: string,
  norm: NormalizeResult,
  mode: "merge" | "replace",
  opts: { confirmed?: boolean; createMissingStakeholders?: boolean } = {},
) {
  const project = await prisma.project.findUniqueOrThrow({ where: { code: projectCode } });
  const existingNodes = await prisma.architectureNode.findMany({
    where: { scopeType: "PROJECT", projectId: project.id },
    include: { owner: { select: { name: true } } },
  });
  const existing: ExistingNode[] = existingNodes.map((n) => ({
    id: n.id, name: n.label, parentId: n.parentId, criticality: n.criticality, status: n.status,
    ownerName: n.owner?.name ?? null, target: dateKey(n.targetDate), note: n.description,
  }));
  const plan = planImport(existing, norm, mode);

  // Governance: replace = HIGH; merge rows that change a filled PIC = HIGH.
  const picChangeOnFilled = plan.updates.some((u) => {
    if (!("pic" in u.changes)) return false;
    const node = existingNodes.find((n) => n.id === u.id);
    return Boolean(node?.ownerStakeholderId);
  });
  if ((mode === "replace" || picChangeOnFilled) && !opts.confirmed) {
    throw new ConfirmationRequiredError(mode === "replace" ? "replacing the whole map" : "changing an already-assigned PIC via import");
  }

  const stakeholders = await prisma.stakeholder.findMany({ select: { id: true, name: true } });
  const stakeByName = new Map(stakeholders.map((s) => [s.name.trim().toLowerCase(), s.id]));

  const result = await prisma.$transaction(async (tx) => {
    const unresolvedPics = new Set<string>();
    const resolvePic = async (pic?: string): Promise<string | null> => {
      if (!pic) return null;
      const key = pic.trim().toLowerCase();
      if (stakeByName.has(key)) return stakeByName.get(key)!;
      if (opts.createMissingStakeholders) {
        const s = await tx.stakeholder.create({ data: { name: pic } });
        stakeByName.set(key, s.id);
        return s.id;
      }
      unresolvedPics.add(pic);
      return null;
    };

    if (mode === "replace") {
      const ids = existingNodes.map((n) => n.id);
      await tx.architectureRelationship.deleteMany({ where: { OR: [{ sourceNodeId: { in: ids } }, { targetNodeId: { in: ids } }] } });
      await tx.raidItem.updateMany({ where: { archNodeId: { in: ids } }, data: { archNodeId: null } });
      // delete leaves-first
      const byId = new Map(existingNodes.map((n) => [n.id, n]));
      const depth = (id: string): number => { let d = 0, c: string | null = id; const g = new Set<string>(); while (c && byId.get(c)?.parentId && !g.has(c)) { g.add(c); c = byId.get(c)!.parentId; d++; } return d; };
      for (const id of ids.sort((a, b) => depth(b) - depth(a))) await tx.architectureNode.delete({ where: { id } });
    }

    const keyToId = new Map<string, string>();
    if (mode === "merge") for (const n of existingNodes) keyToId.set(n.label.trim().toLowerCase(), n.id);

    // creates (first pass: no parent), then set parents
    for (const c of plan.creates) {
      const node = await tx.architectureNode.create({
        data: {
          scopeType: "PROJECT", projectId: project.id, label: c.name,
          criticality: c.criticality ?? null, status: c.status ?? null,
          targetDate: c.target ? new Date(c.target) : null, baselineDate: c.target ? new Date(c.target) : null,
          description: c.note ?? null, ownerStakeholderId: await resolvePic(c.pic), dataConfidence: "PLACEHOLDER",
        },
      });
      keyToId.set(c.key, node.id);
    }
    for (const c of plan.creates) {
      if (c.parentKey) {
        const pid = keyToId.get(c.parentKey);
        if (pid) await tx.architectureNode.update({ where: { id: keyToId.get(c.key)! }, data: { parentId: pid } });
      }
    }
    // updates
    for (const u of plan.updates) {
      const data: Record<string, unknown> = {};
      if (u.changes.criticality) data.criticality = u.changes.criticality;
      if (u.changes.status) data.status = u.changes.status;
      if (u.changes.note) data.description = u.changes.note;
      if (u.changes.target) { data.targetDate = new Date(u.changes.target); }
      if ("pic" in u.changes) data.ownerStakeholderId = await resolvePic(u.changes.pic);
      if ("parentKey" in u.changes) data.parentId = u.changes.parentKey ? keyToId.get(u.changes.parentKey) ?? null : null;
      if (Object.keys(data).length) await tx.architectureNode.update({ where: { id: u.id }, data });
    }
    // links (DEPENDENCY), skip dups/self
    let linkCount = 0;
    for (const l of plan.links) {
      const from = keyToId.get(l.fromKey);
      const to = keyToId.get(l.toKey);
      if (!from || !to || from === to) continue;
      const exists = await tx.architectureRelationship.findFirst({ where: { sourceNodeId: from, targetNodeId: to, type: "DEPENDENCY" } });
      if (!exists) { await tx.architectureRelationship.create({ data: { sourceNodeId: from, targetNodeId: to, type: "DEPENDENCY" } }); linkCount++; }
    }
    return { created: plan.creates.length, updated: plan.updates.length, deleted: plan.deletes.length, links: linkCount, unresolvedPics: [...unresolvedPics], warnings: plan.warnings };
  });

  await recordAudit({
    actorUserId, action: mode === "replace" ? "IMPORT_REPLACE" : "IMPORT_MERGE", entityType: "ArchitectureNode", entityId: null,
    after: { projectCode, reason: `CSV import (${mode})`, ...result },
  });
  return result;
}
