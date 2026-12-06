"use server";

import { getCurrentUser } from "@/lib/auth/current-user";
import { runAction, type ActionResult } from "@/lib/server/action-result";
import * as svc from "@/lib/services/architecture";
import { parseCsv, normalizeRows, planImport, type ExistingNode } from "@/lib/domain/architecture-csv";
import { prisma } from "@/lib/db";
import { dateKey } from "@/lib/domain/architecture";

async function actor() {
  return (await getCurrentUser()).id;
}

export async function createNodeAction(input: Record<string, unknown>): Promise<ActionResult<{ id: string }>> {
  return runAction(async () => { const n = await svc.createNode(await actor(), input as any); return { id: n.id }; });
}

export async function updateNodeAction(
  id: string,
  input: Record<string, unknown>,
  opts: { reason?: string; confirmed?: boolean; expectedUpdatedAt?: string } = {},
): Promise<ActionResult> {
  return runAction(async () => svc.updateNode(await actor(), id, input as any, opts));
}

export async function moveNodeAction(id: string, input: { positionX: number; positionY: number; isPinned?: boolean }): Promise<ActionResult> {
  return runAction(async () => svc.moveNode(await actor(), id, input));
}

export async function reparentNodeAction(id: string, newParentId: string | null, opts: { expectedUpdatedAt?: string } = {}): Promise<ActionResult> {
  return runAction(async () => svc.reparentNode(await actor(), id, newParentId, opts));
}

export async function deleteNodeAction(id: string, confirmed = false): Promise<ActionResult> {
  return runAction(async () => svc.deleteNode(await actor(), id, { confirmed }));
}

export async function addRelationshipAction(input: Record<string, unknown>): Promise<ActionResult> {
  return runAction(async () => svc.addRelationship(await actor(), input as any));
}

export async function updateRelationshipAction(id: string, input: Record<string, unknown>): Promise<ActionResult> {
  return runAction(async () => svc.updateRelationship(await actor(), id, input as any));
}

export async function removeRelationshipAction(id: string): Promise<ActionResult> {
  return runAction(async () => svc.removeRelationship(await actor(), id));
}

export async function addRaidAction(input: Record<string, unknown>): Promise<ActionResult> {
  return runAction(async () => svc.addRaid(await actor(), input as any));
}

export async function toggleRaidAction(id: string): Promise<ActionResult> {
  return runAction(async () => svc.toggleRaid(await actor(), id));
}

export async function upsertBudgetAction(input: Record<string, unknown>): Promise<ActionResult> {
  return runAction(async () => svc.upsertBudget(await actor(), input as any));
}

/** Non-mutating preview of a CSV import (for the dialog). */
export async function previewImportAction(
  projectCode: string,
  text: string,
  mode: "merge" | "replace",
): Promise<ActionResult<{ creates: number; updates: number; deletes: number; links: number; warnings: string[]; unresolvedPics: string[]; error?: string }>> {
  return runAction(async () => {
    const project = await prisma.project.findUniqueOrThrow({ where: { code: projectCode } });
    const existingNodes = await prisma.architectureNode.findMany({ where: { scopeType: "PROJECT", projectId: project.id }, include: { owner: { select: { name: true } } } });
    const existing: ExistingNode[] = existingNodes.map((n) => ({ id: n.id, name: n.label, parentId: n.parentId, criticality: n.criticality, status: n.status, ownerName: n.owner?.name ?? null, target: dateKey(n.targetDate), note: n.description }));
    const norm = normalizeRows(parseCsv(text));
    if (norm.error) return { creates: 0, updates: 0, deletes: 0, links: 0, warnings: norm.warnings, unresolvedPics: [], error: norm.error };
    const plan = planImport(existing, norm, mode);
    const names = new Map(existingNodes.map((n) => [n.label.trim().toLowerCase(), n.ownerStakeholderId]));
    const stake = await prisma.stakeholder.findMany({ select: { name: true } });
    const stakeNames = new Set(stake.map((s) => s.name.trim().toLowerCase()));
    const unresolvedPics = [
      ...new Set(
        [...plan.creates.map((c) => c.pic), ...plan.updates.map((u) => (u.changes as any).pic)]
          .filter((p): p is string => Boolean(p) && !stakeNames.has(p.trim().toLowerCase())),
      ),
    ];
    void names;
    return { creates: plan.creates.length, updates: plan.updates.length, deletes: plan.deletes.length, links: plan.links.length, warnings: plan.warnings, unresolvedPics };
  });
}

/** Build the SteerCo report PDF (text tables). Returns base64 for client download. */
export async function reportPdfAction(): Promise<ActionResult<{ base64: string; filename: string }>> {
  try {
    const { buildReportPdf } = await import("@/lib/server/report-pdf");
    const data = await svc.getReportData();
    const bytes = await buildReportPdf(data);
    const base64 = Buffer.from(bytes).toString("base64");
    return { ok: true, data: { base64, filename: `SteerCo-EnterpriseDataMap-${data.generatedAt}.pdf` } };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Report export failed" };
  }
}

/** Export a project's surrounding to CSV text (no mutation). */
export async function exportCsvAction(projectCode: string): Promise<ActionResult<{ csv: string; filename: string }>> {
  try {
    const csv = await svc.exportCsv(projectCode);
    return { ok: true, data: { csv, filename: `surrounding-${projectCode}.csv` } };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Export failed" };
  }
}

export async function applyImportAction(
  projectCode: string,
  text: string,
  mode: "merge" | "replace",
  opts: { confirmed?: boolean; createMissingStakeholders?: boolean } = {},
): Promise<ActionResult> {
  return runAction(async () => {
    const norm = normalizeRows(parseCsv(text));
    if (norm.error) throw new Error(norm.error);
    return svc.applyImportPlan(await actor(), projectCode, norm, mode, opts);
  });
}
