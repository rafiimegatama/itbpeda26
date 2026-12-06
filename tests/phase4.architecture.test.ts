import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/current-user";
import * as svc from "@/lib/services/architecture";
import { ConfirmationRequiredError, ReasonRequiredError, EditConflictError } from "@/lib/services/governance";
import {
  isOverdue, needsAction, percentComplete, projectRag, wouldCreateCycle, impactDownstream, topRisks, subtreeIds,
  type ArchNodeLike,
} from "@/lib/domain/architecture";
import { parseCsv, normalizeRows, planImport, csvQuote, type ExistingNode } from "@/lib/domain/architecture-csv";
import { computeLayout, ROOT_ID, NODE_W, NODE_H, ROOT_W, ROOT_H, type LayoutNode } from "@/components/architecture/layout";

const TODAY = "2026-12-05";
const n = (p: Partial<ArchNodeLike> & { id: string }): ArchNodeLike => ({ projectId: "p", parentId: null, status: null, criticality: null, ownerStakeholderId: null, targetDate: null, ...p });

describe("domain: rules", () => {
  it("overdue only when not done and target in the past", () => {
    expect(isOverdue(n({ id: "1", status: "IN_PROGRESS", targetDate: "2026-11-01" }), TODAY)).toBe(true);
    expect(isOverdue(n({ id: "2", status: "DONE", targetDate: "2026-11-01" }), TODAY)).toBe(false);
    expect(isOverdue(n({ id: "3", status: "IN_PROGRESS", targetDate: "2027-01-01" }), TODAY)).toBe(false);
  });

  it("needsAction = overdue OR (not done, Critical/High, missing PIC or target)", () => {
    expect(needsAction(n({ id: "1", status: "PLANNED", criticality: "CRITICAL" }), TODAY)).toBe(true); // no pic/target
    expect(needsAction(n({ id: "2", status: "PLANNED", criticality: "CRITICAL", ownerStakeholderId: "s", targetDate: "2027-01-01" }), TODAY)).toBe(false);
    expect(needsAction(n({ id: "3", status: "PLANNED", criticality: "MODERATE" }), TODAY)).toBe(false);
  });

  it("percentComplete", () => {
    expect(percentComplete([])).toBe(0);
    expect(percentComplete([n({ id: "1", status: "DONE" }), n({ id: "2", status: "PLANNED" })])).toBe(50);
  });

  it("RAG incl empty project = NO_DATA", () => {
    expect(projectRag([], TODAY)).toBe("NO_DATA");
    expect(projectRag([n({ id: "1", status: "AT_RISK", criticality: "CRITICAL" })], TODAY)).toBe("RED");
    expect(projectRag([n({ id: "1", status: "AT_RISK", criticality: "HIGH" })], TODAY)).toBe("AMBER");
    expect(projectRag([n({ id: "1", status: "DONE", criticality: "CRITICAL" })], TODAY)).toBe("GREEN");
  });

  it("reparent cycle detection", () => {
    const nodes = [{ id: "a", parentId: null }, { id: "b", parentId: "a" }, { id: "c", parentId: "b" }];
    expect(wouldCreateCycle("a", "c", nodes)).toBe(true); // a under its own descendant
    expect(wouldCreateCycle("a", "a", nodes)).toBe(true);
    expect(wouldCreateCycle("c", "a", nodes)).toBe(false);
    expect(subtreeIds("a", nodes).sort()).toEqual(["a", "b", "c"]);
  });

  it("impact BFS downstream, cross-project and cycle-safe", () => {
    const rels = [
      { sourceNodeId: "A", targetNodeId: "B" }, // proj1
      { sourceNodeId: "B", targetNodeId: "C" }, // cross-project
      { sourceNodeId: "C", targetNodeId: "A" }, // cycle
    ];
    expect(impactDownstream("A", rels).sort()).toEqual(["B", "C"]);
  });

  it("topRisks picks critical/high at-risk/overdue, max 5", () => {
    const entries = [
      { node: { ...n({ id: "1", status: "AT_RISK", criticality: "CRITICAL" }), label: "x" }, projectCode: "MDM", hasOpenRiskOrIssue: false },
      { node: { ...n({ id: "2", status: "DONE", criticality: "CRITICAL" }), label: "y" }, projectCode: "MDM", hasOpenRiskOrIssue: false },
      { node: { ...n({ id: "3", status: "PLANNED", criticality: "MODERATE" }), label: "z" }, projectCode: "MDM", hasOpenRiskOrIssue: true },
    ];
    const r = topRisks(entries, TODAY);
    expect(r.map((e) => e.node.id)).toEqual(["1"]);
  });
});

describe("domain: CSV", () => {
  it("parses delimiters and quotes", () => {
    expect(parseCsv("a,b\n1,2")).toEqual([["a", "b"], ["1", "2"]]);
    expect(parseCsv("a;b\n1;2")).toEqual([["a", "b"], ["1", "2"]]);
    expect(parseCsv('a,b\n"x,y",2')).toEqual([["a", "b"], ["x,y", "2"]]);
  });

  it("formula injection is neutralized on export", () => {
    expect(csvQuote("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(csvQuote("+1")).toBe("'+1");
    expect(csvQuote("safe")).toBe("safe");
  });

  it("normalizeRows: unknown values warn, row limit enforced", () => {
    const rows = parseCsv("nama,kekritisan,status\nX,Bogus,Berjalan");
    const norm = normalizeRows(rows);
    expect(norm.records[0].status).toBe("IN_PROGRESS");
    expect(norm.records[0].criticality).toBeUndefined();
    expect(norm.warnings.some((w) => /criticality .*not recognized/i.test(w))).toBe(true);

    const big = ["nama", ...Array.from({ length: 301 }, (_, i) => `n${i}`)].join("\n");
    expect(normalizeRows(parseCsv(big)).error).toMatch(/Max 300/);
  });

  it("planImport: creates, links (X influences dep), cycle warned", () => {
    const existing: ExistingNode[] = [];
    const norm = normalizeRows(parseCsv("nama,induk,dependensi\nX,,\nY,X,X"));
    const plan = planImport(existing, norm, "merge");
    expect(plan.creates.length).toBe(2);
    expect(plan.links).toEqual([{ fromKey: "y", toKey: "x" }]);

    const cyc = normalizeRows(parseCsv("nama,induk\nX,Y\nY,X"));
    const p2 = planImport([], cyc, "merge");
    expect(p2.warnings.some((w) => /cycle/i.test(w))).toBe(true);
  });
});

describe("map layout: no node overlap", () => {
  const mk = (n: number, parent: (i: number) => string | null): LayoutNode[] =>
    Array.from({ length: n }, (_, i) => ({ id: `n${i}`, parentId: parent(i), isPinned: false, positionX: 0, positionY: 0 }));

  const firstOverlap = (nodes: LayoutNode[], mode: "tree" | "radial"): [string, string] | null => {
    const pos = computeLayout(nodes, mode, new Set());
    const ids = [...pos.keys()];
    const size = (id: string) => (id === ROOT_ID ? { w: ROOT_W, h: ROOT_H } : { w: NODE_W, h: NODE_H });
    for (let i = 0; i < ids.length; i += 1) {
      for (let j = i + 1; j < ids.length; j += 1) {
        const a = pos.get(ids[i])!, b = pos.get(ids[j])!;
        const sa = size(ids[i]), sb = size(ids[j]);
        const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
        if (dx < (sa.w + sb.w) / 2 - 0.5 && dy < (sa.h + sb.h) / 2 - 0.5) return [ids[i], ids[j]];
      }
    }
    return null;
  };

  const flat22 = mk(22, () => null); // the real AIPL shape
  const flat200 = mk(200, () => null);
  const tree500 = mk(500, (i) => (i === 0 ? null : `n${Math.floor((i - 1) / 4)}`));

  for (const [name, nodes] of [["AIPL 22 (flat)", flat22], ["200 (flat)", flat200], ["500 (tree)", tree500]] as const) {
    it(`radial: ${name} has no overlap`, () => expect(firstOverlap(nodes, "radial")).toBeNull());
    it(`tree: ${name} has no overlap`, () => expect(firstOverlap(nodes, "tree")).toBeNull());
  }
});

describe("export: consultant PDF", () => {
  // 1x1 transparent PNG so embedPng has valid bytes.
  const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));

  it("builds an A3-landscape PDF embedding the map + KPIs", async () => {
    const { buildMapPdf } = await import("@/components/architecture/map-pdf");
    const { PDFDocument } = await import("pdf-lib");
    const bytes = await buildMapPdf({
      projectName: "AI Product Line", projectCode: "AIPL", date: "2026-12-06",
      png: PNG.buffer, kpis: { total: 22, criticalOpen: 4, atRisk: 2, pctComplete: 9, needsAction: 7 },
    });
    expect(bytes.length).toBeGreaterThan(400);
    const pdf = await PDFDocument.load(bytes);
    const page = pdf.getPages()[0];
    expect(Math.round(page.getWidth())).toBe(1191); // A3 landscape
    expect(Math.round(page.getHeight())).toBe(842);
  });
});

// --- Integration (DB) ---
let actorId: string;
let mdmId: string;
const created = { nodes: [] as string[] };

beforeAll(async () => {
  actorId = (await getCurrentUser()).id;
  mdmId = (await prisma.project.findUniqueOrThrow({ where: { code: "MDM" } })).id;
});

afterAll(async () => {
  const ids = (await prisma.architectureNode.findMany({ where: { projectId: mdmId }, select: { id: true } })).map((x) => x.id);
  await prisma.architectureRelationship.deleteMany({ where: { OR: [{ sourceNodeId: { in: ids } }, { targetNodeId: { in: ids } }] } });
  await prisma.raidItem.deleteMany({ where: { archNodeId: { in: ids } } });
  // leaves-first
  const byId = new Map((await prisma.architectureNode.findMany({ where: { projectId: mdmId }, select: { id: true, parentId: true } })).map((x) => [x.id, x.parentId]));
  const depth = (id: string) => { let d = 0, c: string | null = id; const g = new Set<string>(); while (c && byId.get(c) && !g.has(c)) { g.add(c); c = byId.get(c)!; d++; } return d; };
  for (const id of [...byId.keys()].sort((a, b) => depth(b) - depth(a))) await prisma.architectureNode.delete({ where: { id } }).catch(() => {});
  await prisma.stakeholder.deleteMany({ where: { name: { in: ["CSV Owner X"] } } });
  await prisma.$disconnect();
});

describe("integration: governance + audit", () => {
  it("creates a node and audits it", async () => {
    const node = await svc.createNode(actorId, { projectId: mdmId, label: "Security" });
    created.nodes.push(node.id);
    const audit = await prisma.auditLog.count({ where: { entityType: "ArchitectureNode", entityId: node.id, action: "CREATE" } });
    expect(audit).toBe(1);
  });

  it("changing a filled criticality needs a reason; then applies + audits", async () => {
    const node = await svc.createNode(actorId, { projectId: mdmId, label: "Encryption", criticality: "HIGH" });
    created.nodes.push(node.id);
    await expect(svc.updateNode(actorId, node.id, { criticality: "CRITICAL" })).rejects.toBeInstanceOf(ReasonRequiredError);
    const updated = await svc.updateNode(actorId, node.id, { criticality: "CRITICAL" }, { reason: "regulator escalation" });
    expect(updated.criticality).toBe("CRITICAL");
    const a = await prisma.auditLog.findFirst({ where: { entityType: "ArchitectureNode", entityId: node.id, action: "UPDATE" }, orderBy: { createdAt: "desc" } });
    expect(a?.afterSnapshot).toContain("regulator escalation");
  });

  it("changing a filled PIC is HIGH (reason + confirm)", async () => {
    const s1 = await prisma.stakeholder.create({ data: { name: "PIC One" } });
    const s2 = await prisma.stakeholder.create({ data: { name: "PIC Two" } });
    const node = await svc.createNode(actorId, { projectId: mdmId, label: "Access", ownerStakeholderId: s1.id });
    created.nodes.push(node.id);
    await expect(svc.updateNode(actorId, node.id, { ownerStakeholderId: s2.id }, { reason: "handover" })).rejects.toBeInstanceOf(ConfirmationRequiredError);
    const ok = await svc.updateNode(actorId, node.id, { ownerStakeholderId: s2.id }, { reason: "handover", confirmed: true });
    expect(ok.ownerStakeholderId).toBe(s2.id);
    await prisma.stakeholder.deleteMany({ where: { id: { in: [s1.id, s2.id] } } }).catch(() => {});
  });

  it("first-time target set is MEDIUM (no reason needed) and sets baseline", async () => {
    const node = await svc.createNode(actorId, { projectId: mdmId, label: "Catalog" });
    created.nodes.push(node.id);
    const u = await svc.updateNode(actorId, node.id, { targetDate: "2027-03-31" });
    expect(u.targetDate?.toISOString().slice(0, 10)).toBe("2027-03-31");
    expect(u.baselineDate?.toISOString().slice(0, 10)).toBe("2027-03-31");
  });

  it("rejects stale updatedAt (edit conflict)", async () => {
    const node = await svc.createNode(actorId, { projectId: mdmId, label: "Conflicted" });
    created.nodes.push(node.id);
    await expect(svc.updateNode(actorId, node.id, { label: "X" }, { expectedUpdatedAt: "2000-01-01T00:00:00.000Z" })).rejects.toBeInstanceOf(EditConflictError);
  });

  it("deleting a node with children needs confirmation; then removes the subtree", async () => {
    const parent = await svc.createNode(actorId, { projectId: mdmId, label: "ParentDel" });
    const child = await svc.createNode(actorId, { projectId: mdmId, label: "ChildDel", parentId: parent.id });
    created.nodes.push(parent.id, child.id);
    await expect(svc.deleteNode(actorId, parent.id)).rejects.toBeInstanceOf(ConfirmationRequiredError);
    await svc.deleteNode(actorId, parent.id, { confirmed: true });
    expect(await prisma.architectureNode.findUnique({ where: { id: parent.id } })).toBeNull();
    expect(await prisma.architectureNode.findUnique({ where: { id: child.id } })).toBeNull();
  });

  it("relationship: no self-link, no duplicate", async () => {
    const a = await svc.createNode(actorId, { projectId: mdmId, label: "RelA" });
    const b = await svc.createNode(actorId, { projectId: mdmId, label: "RelB" });
    created.nodes.push(a.id, b.id);
    await expect(svc.addRelationship(actorId, { sourceNodeId: a.id, targetNodeId: a.id })).rejects.toThrow(/itself/);
    await svc.addRelationship(actorId, { sourceNodeId: a.id, targetNodeId: b.id });
    await expect(svc.addRelationship(actorId, { sourceNodeId: a.id, targetNodeId: b.id })).rejects.toThrow(/already exists/);
  });

  it("updateRelationship sets state, relabels, and blocks a duplicate type", async () => {
    const a = await svc.createNode(actorId, { projectId: mdmId, label: "URa" });
    const b = await svc.createNode(actorId, { projectId: mdmId, label: "URb" });
    created.nodes.push(a.id, b.id);
    const rel = await svc.addRelationship(actorId, { sourceNodeId: a.id, targetNodeId: b.id, type: "DEPENDENCY" });
    expect((await svc.updateRelationship(actorId, rel.id, { state: "BLOCKED" })).state).toBe("BLOCKED");
    expect((await svc.updateRelationship(actorId, rel.id, { label: "feeds" })).label).toBe("feeds");
    // an ASSOCIATION of the same pair already-coexists ⇒ retyping dep→assoc must conflict
    await svc.addRelationship(actorId, { sourceNodeId: a.id, targetNodeId: b.id, type: "ASSOCIATION" });
    await expect(svc.updateRelationship(actorId, rel.id, { type: "ASSOCIATION" })).rejects.toThrow(/already exists/);
  });

  it("getProjectKpis reflects the seeded AIPL surrounding", async () => {
    const k = await svc.getProjectKpis("AIPL");
    expect(k.total).toBe(22);
    expect(k.criticalOpen).toBe(4);
    expect(k.atRisk).toBe(2);
    expect(k.pctComplete).toBe(9);
    expect(k.needsAction).toBe(7);
  });

  it("reparent cannot create a cycle", async () => {
    const p = await svc.createNode(actorId, { projectId: mdmId, label: "RpP" });
    const c = await svc.createNode(actorId, { projectId: mdmId, label: "RpC", parentId: p.id });
    created.nodes.push(p.id, c.id);
    await expect(svc.reparentNode(actorId, p.id, c.id)).rejects.toThrow(/cycle/);
  });

  it("CSV import merge is transactional and creates nodes + links; replace needs confirm", async () => {
    const csv = "nama,induk,kekritisan,dependensi\nImpRoot,,High,\nImpChild,ImpRoot,Critical,ImpRoot";
    const norm = normalizeRows(parseCsv(csv));
    const res = await svc.applyImportPlan(actorId, "MDM", norm, "merge");
    expect(res.created).toBe(2);
    expect(res.links).toBe(1);
    const child = await prisma.architectureNode.findFirst({ where: { projectId: mdmId, label: "ImpChild" } });
    const root = await prisma.architectureNode.findFirst({ where: { projectId: mdmId, label: "ImpRoot" } });
    expect(child?.parentId).toBe(root!.id);
    created.nodes.push(child!.id, root!.id);

    // replace without confirm must be rejected and change nothing
    const before = await prisma.architectureNode.count({ where: { projectId: mdmId } });
    await expect(svc.applyImportPlan(actorId, "MDM", normalizeRows(parseCsv("nama\nOnly")), "replace")).rejects.toBeInstanceOf(ConfirmationRequiredError);
    const after = await prisma.architectureNode.count({ where: { projectId: mdmId } });
    expect(after).toBe(before);
  });

  it("exports CSV with header, labels, and dependencies (formula-safe)", async () => {
    const a = await svc.createNode(actorId, { projectId: mdmId, label: "ExpA", criticality: "HIGH", status: "IN_PROGRESS" });
    const b = await svc.createNode(actorId, { projectId: mdmId, label: "ExpB", parentId: a.id });
    await svc.addRelationship(actorId, { sourceNodeId: a.id, targetNodeId: b.id, type: "DEPENDENCY" });
    created.nodes.push(a.id, b.id);
    const csv = await svc.exportCsv("MDM");
    expect(csv.split("\r\n")[0]).toBe("nama,induk,kekritisan,status,target,pic,catatan,dependensi");
    expect(csv).toContain("ExpA");
    expect(csv).toMatch(/ExpA,.*High,In Progress/);
    expect(csv).toContain("ExpB"); // dependency of ExpA
  });

  it("CSV replace with confirmation removes old nodes and creates new ones (transactional)", async () => {
    await svc.createNode(actorId, { projectId: mdmId, label: "OldOne" });
    const norm = normalizeRows(parseCsv("nama\nFreshRoot"));
    const res = await svc.applyImportPlan(actorId, "MDM", norm, "replace", { confirmed: true });
    expect(res.deleted).toBeGreaterThanOrEqual(1);
    const names = (await prisma.architectureNode.findMany({ where: { projectId: mdmId }, select: { label: true } })).map((x) => x.label);
    expect(names).toContain("FreshRoot");
    expect(names).not.toContain("OldOne");
    const fresh = await prisma.architectureNode.findFirst({ where: { projectId: mdmId, label: "FreshRoot" } });
    if (fresh) created.nodes.push(fresh.id);
  });

  it("cross-project dependency is listed and report data computes RAG", async () => {
    const ndlId = (await prisma.project.findUniqueOrThrow({ where: { code: "NDL" } })).id;
    const m = await svc.createNode(actorId, { projectId: mdmId, label: "MDM Golden", criticality: "CRITICAL", status: "AT_RISK" });
    const n = await svc.createNode(actorId, { projectId: ndlId, label: "NDL Silver" });
    created.nodes.push(m.id, n.id);
    await svc.addRelationship(actorId, { sourceNodeId: m.id, targetNodeId: n.id, type: "DEPENDENCY" });
    const links = await svc.listCrossProjectLinks();
    expect(links.some((l) => l.source.projectCode === "MDM" && l.target.projectCode === "NDL")).toBe(true);
    const report = await svc.getReportData();
    const mdm = report.projects.find((p) => p.code === "MDM");
    expect(mdm?.rag).toBe("Red"); // CRITICAL + AT_RISK
    // cleanup NDL node too
    await prisma.architectureRelationship.deleteMany({ where: { sourceNodeId: m.id } });
    await prisma.architectureNode.delete({ where: { id: n.id } }).catch(() => {});
  });

  it("budget upsert computes used% and capacity flags high load", async () => {
    await svc.upsertBudget(actorId, { projectId: mdmId, plannedAmount: 1000, actualAmount: 500, dataConfidence: "PLACEHOLDER" });
    const budgets = await svc.listBudgets();
    expect(budgets.find((b) => b.code === "MDM")?.usedPct).toBe(50);

    const s = await prisma.stakeholder.create({ data: { name: "Load PIC" } });
    const ids: string[] = [];
    for (let i = 0; i < 9; i++) {
      const n = await svc.createNode(actorId, { projectId: mdmId, label: `Load ${i}`, status: "IN_PROGRESS", ownerStakeholderId: s.id });
      ids.push(n.id);
    }
    created.nodes.push(...ids);
    const cap = await svc.getCapacity();
    const row = cap.find((c) => c.pic === "Load PIC");
    expect(row?.open).toBe(9);
    expect(row?.highLoad).toBe(true);

    await prisma.projectBudget.deleteMany({ where: { projectId: mdmId } });
    await prisma.architectureNode.deleteMany({ where: { id: { in: ids } } });
    await prisma.stakeholder.delete({ where: { id: s.id } }).catch(() => {});
  });

  it("invariant: still exactly 33 AIPL initiatives", async () => {
    const aipl = await prisma.project.findUniqueOrThrow({ where: { code: "AIPL" } });
    expect(await prisma.initiative.count({ where: { projectId: aipl.id } })).toBe(33);
  });

  // End-to-end for the map's core promise: create a node, draw a dependency
  // link, then re-read the project scope == a page reload, and confirm the
  // dashed link survived and maps to the "dep" render kind. Drives the service
  // layer that the create/link server actions delegate to (the action wrapper
  // additionally calls revalidatePath, a Next request-scope concern that can't
  // run headlessly; a browser-drag Playwright variant is the heavier follow-up).
  it("e2e: create node → link dependency → reload → still a dashed edge", async () => {
    const a = await svc.createNode(actorId, { projectId: mdmId, parentId: null, label: "E2E Source" });
    const b = await svc.createNode(actorId, { projectId: mdmId, parentId: null, label: "E2E Target" });
    created.nodes.push(a.id, b.id);
    await svc.addRelationship(actorId, { sourceNodeId: a.id, targetNodeId: b.id, type: "DEPENDENCY" });

    // "Reload": re-read the project scope exactly as the page does on navigation.
    const scope = await svc.getProjectScope("MDM");
    const rel = scope!.relationships.find((r) => r.sourceNodeId === a.id && r.targetNodeId === b.id);
    expect(rel).toBeTruthy();
    expect(rel!.type).toBe("DEPENDENCY");
    const kind = rel!.state === "BLOCKED" || rel!.state === "BROKEN" ? "blocked" : rel!.type === "ASSOCIATION" ? "assoc" : "dep";
    expect(kind).toBe("dep"); // dashed dependency edge in the map
  });
});
