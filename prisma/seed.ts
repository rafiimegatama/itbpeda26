import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../lib/auth/password";

const prisma = new PrismaClient();

// Credentials login users — all the same role for now (per request). Passwords
// are hashed with scrypt at seed time; the plaintext here is a shared dev
// password and should be rotated / moved to secure provisioning for prod.
const LOGIN_USERS: { username: string; name: string; password: string }[] = [
  { username: "taka.feb", name: "Taka Feb", password: "Mandiri123" },
  { username: "rafii.pm", name: "Rafii PM", password: "Mandiri123" },
  { username: "dylan.karam", name: "Dylan Karam", password: "Mandiri123" },
  { username: "raka.pradana", name: "Raka Pradana", password: "Mandiri123" },
];

/**
 * Seed — idempotent (upsert by unique keys). Creates the four known projects
 * and exactly 33 AI Product Line initiatives (AIPL-001..AIPL-033) as
 * PLACEHOLDERS. Initiative names/descriptions are intentionally null — they are
 * NOT invented (DR-001); the UI shows "Awaiting data" until real values arrive.
 */

const PROJECTS: { code: string; name: string }[] = [
  { code: "MDM", name: "Master Data Management" },
  { code: "NDL", name: "New Data Lakehouse" },
  { code: "AIPL", name: "AI Product Line" },
  { code: "MM", name: "Mandiri Melesat" },
];

const INTEGRATIONS = ["EXCEL", "SHAREPOINT", "GRAPH", "N8N"];

function pad(n: number): string {
  return n.toString().padStart(3, "0");
}

// --- AIPL surrounding sample data (labelled PLACEHOLDER, see caller) ---------
type SurroundingSeed = {
  name: string;
  criticality: "CRITICAL" | "HIGH" | "MODERATE" | "NON_CRITICAL";
  status: "PLANNED" | "IN_PROGRESS" | "AT_RISK" | "DONE";
  owner?: string;
  target?: string;
};

const AIPL_SURROUNDING: SurroundingSeed[] = [
  { name: "Credit Risk Scoring", criticality: "CRITICAL", status: "AT_RISK", owner: "Tim Risk & Analytics", target: "2027-03-31" },
  { name: "AI for PAM", criticality: "CRITICAL", status: "AT_RISK", owner: "Tim Security", target: "2027-02-28" },
  { name: "AI SOC 2.0", criticality: "CRITICAL", status: "IN_PROGRESS", owner: "Tim Security" },
  { name: "AI for Treasury / Trader", criticality: "CRITICAL", status: "PLANNED" },
  { name: "NAK Credit Memo Gen.", criticality: "HIGH", status: "IN_PROGRESS", owner: "Tim Risk & Analytics" },
  { name: "AI for Penetration Test", criticality: "HIGH", status: "PLANNED", owner: "Tim Security" },
  { name: "AI for Virtual Patch Management", criticality: "HIGH", status: "IN_PROGRESS" },
  { name: "Data Quality & Engineering", criticality: "HIGH", status: "IN_PROGRESS", owner: "Tim Data Platform", target: "2027-04-30" },
  { name: "AI for FInance", criticality: "HIGH", status: "IN_PROGRESS", owner: "Tim AI Platform" },
  { name: "Ai for Auto Recon & Accounting", criticality: "HIGH", status: "PLANNED" },
  { name: "AI for SDLC 2.0", criticality: "HIGH", status: "DONE", owner: "Tim AI Platform" },
  { name: "Enterprise Doc Processing", criticality: "MODERATE", status: "IN_PROGRESS", owner: "Tim AI Platform" },
  { name: "AI for Legal & Procurement", criticality: "MODERATE", status: "PLANNED" },
  { name: "VerifAI Expansion", criticality: "MODERATE", status: "IN_PROGRESS" },
  { name: "AI for QM", criticality: "MODERATE", status: "IN_PROGRESS" },
  { name: "AI for BM & RM Assistant", criticality: "MODERATE", status: "PLANNED" },
  { name: "AI Kopra Implementor", criticality: "MODERATE", status: "IN_PROGRESS" },
  { name: "AI for IHSP 2.0", criticality: "MODERATE", status: "PLANNED" },
  { name: "AI Chatbot for Livin", criticality: "NON_CRITICAL", status: "DONE" },
  { name: "AI for Chatbot", criticality: "NON_CRITICAL", status: "IN_PROGRESS" },
  { name: "Personal Finance Manager", criticality: "NON_CRITICAL", status: "PLANNED" },
  { name: "AI for CCTV", criticality: "NON_CRITICAL", status: "IN_PROGRESS" },
];

// source → target (source influences / feeds target)
const AIPL_DEPS: [string, string][] = [
  ["Data Quality & Engineering", "Credit Risk Scoring"],
  ["Data Quality & Engineering", "AI for QM"],
  ["AI SOC 2.0", "AI for PAM"],
  ["AI for Virtual Patch Management", "AI for Penetration Test"],
  ["Credit Risk Scoring", "NAK Credit Memo Gen."],
  ["Enterprise Doc Processing", "AI for Legal & Procurement"],
];

async function stakeholderByName(name: string): Promise<string> {
  const existing = await prisma.stakeholder.findFirst({ where: { name } });
  if (existing) return existing.id;
  const created = await prisma.stakeholder.create({ data: { name } });
  return created.id;
}

async function seedAiplSurrounding(projectId: string): Promise<void> {
  const ownerIds = new Map<string, string>();
  for (const s of AIPL_SURROUNDING) {
    if (s.owner && !ownerIds.has(s.owner)) ownerIds.set(s.owner, await stakeholderByName(s.owner));
  }

  for (const s of AIPL_SURROUNDING) {
    const existing = await prisma.architectureNode.findFirst({
      where: { scopeType: "PROJECT", projectId, label: s.name },
    });
    const ownerId = s.owner ? ownerIds.get(s.owner) ?? null : null;
    const target = s.target ? new Date(s.target) : null;
    if (!existing) {
      await prisma.architectureNode.create({
        data: {
          scopeType: "PROJECT",
          projectId,
          label: s.name,
          criticality: s.criticality,
          status: s.status,
          ownerStakeholderId: ownerId,
          targetDate: target,
          baselineDate: target,
          dataConfidence: "PLACEHOLDER",
        },
      });
    } else {
      // Backfill only fields that are still empty — never clobber real edits.
      const data: Record<string, unknown> = {};
      if (existing.criticality == null) data.criticality = s.criticality;
      if (existing.status == null) data.status = s.status;
      if (existing.ownerStakeholderId == null && ownerId) data.ownerStakeholderId = ownerId;
      if (existing.targetDate == null && target) { data.targetDate = target; data.baselineDate = target; }
      if (Object.keys(data).length) await prisma.architectureNode.update({ where: { id: existing.id }, data });
    }
  }

  const idByName = new Map<string, string>();
  for (const n of await prisma.architectureNode.findMany({ where: { scopeType: "PROJECT", projectId }, select: { id: true, label: true } })) {
    idByName.set(n.label, n.id);
  }
  for (const [from, to] of AIPL_DEPS) {
    const sourceNodeId = idByName.get(from);
    const targetNodeId = idByName.get(to);
    if (!sourceNodeId || !targetNodeId) continue;
    const dup = await prisma.architectureRelationship.findFirst({ where: { sourceNodeId, targetNodeId, type: "DEPENDENCY" } });
    if (!dup) await prisma.architectureRelationship.create({ data: { sourceNodeId, targetNodeId, type: "DEPENDENCY", dataConfidence: "PLACEHOLDER" } });
  }
}

async function main() {
  // Projects
  for (const p of PROJECTS) {
    await prisma.project.upsert({
      where: { code: p.code },
      update: { name: p.name },
      create: {
        code: p.code,
        name: p.name,
        health: "NOT_STARTED",
        progress: 0,
      },
    });
  }

  const aipl = await prisma.project.findUniqueOrThrow({ where: { code: "AIPL" } });

  // Exactly 33 AIPL initiatives — placeholders, linked to AIPL (DR-002)
  for (let i = 1; i <= 33; i++) {
    const code = `AIPL-${pad(i)}`;
    await prisma.initiative.upsert({
      where: { code },
      update: { projectId: aipl.id }, // keep linkage; do not overwrite name
      create: {
        code,
        projectId: aipl.id,
        name: null, // placeholder — not invented
        description: null,
        status: "NOT_STARTED",
        progress: 0,
        dataConfidence: "PLACEHOLDER",
      },
    });
  }

  // --- AIPL architecture surrounding (EDA Map) ----------------------------
  // The 22 surrounding nodes are the AI Product Line's product lines (real
  // names, already in the workspace). Their criticality/status/owner/target
  // and the dependency links are SAMPLE values so the map and KPIs are
  // meaningful out of the box — every node keeps dataConfidence = PLACEHOLDER
  // and the UI badges it "Placeholder". This backfill never overwrites a field
  // that already has a value, so real data entered later is preserved.
  await seedAiplSurrounding(aipl.id);

  // Integration rows — all NOT_CONNECTED (no simulated sync)
  for (const key of INTEGRATIONS) {
    await prisma.integrationConfiguration.upsert({
      where: { key },
      update: {},
      create: { key, status: "NOT_CONNECTED" },
    });
  }

  // Operator user — stand-in actor for the audit trail until authentication
  // is implemented in Phase 6. Clearly a placeholder single operator.
  await prisma.user.upsert({
    where: { email: "operator@local" },
    update: {},
    create: {
      email: "operator@local",
      name: "Operator",
      role: "IT_BUSINESS_PARTNER",
    },
  });

  // Credentials login users (same role for all, for now).
  for (const u of LOGIN_USERS) {
    const passwordHash = hashPassword(u.password);
    await prisma.user.upsert({
      where: { username: u.username },
      update: { name: u.name, role: "IT_BUSINESS_PARTNER", isActive: true, passwordHash },
      create: { username: u.username, email: `${u.username}@itbp.local`, name: u.name, role: "IT_BUSINESS_PARTNER", isActive: true, passwordHash },
    });
  }

  // Marker
  await prisma.appMeta.upsert({
    where: { key: "seed_version" },
    update: { value: "phase4-eda-refine" },
    create: { key: "seed_version", value: "phase4-eda-refine" },
  });

  // Report counts
  const projectCount = await prisma.project.count();
  const aiplInitiatives = await prisma.initiative.count({ where: { projectId: aipl.id } });
  const distinctCodes = (
    await prisma.initiative.findMany({ select: { code: true } })
  ).map((x) => x.code);
  const uniqueCodes = new Set(distinctCodes).size;

  console.log(JSON.stringify({ projectCount, aiplInitiatives, uniqueCodes }, null, 2));

  if (aiplInitiatives !== 33) {
    throw new Error(`AIPL initiative count must be 33, got ${aiplInitiatives}`);
  }
  if (uniqueCodes !== distinctCodes.length) {
    throw new Error("Initiative codes must be unique");
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
