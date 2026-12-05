import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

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

  // Marker
  await prisma.appMeta.upsert({
    where: { key: "seed_version" },
    update: { value: "phase2-step9" },
    create: { key: "seed_version", value: "phase2-step9" },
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
