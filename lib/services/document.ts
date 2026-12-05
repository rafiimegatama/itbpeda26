import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { prisma } from "@/lib/db";
import { recordAudit } from "@/lib/services/audit";
import { extractFromPages, detectReportingPeriod, ExtractedCandidate } from "@/lib/services/extraction";

const UPLOAD_DIR = path.join(process.cwd(), "uploads");

function isPdf(buf: Buffer): boolean {
  // Magic number %PDF
  return buf.length > 4 && buf.toString("latin1", 0, 5) === "%PDF-";
}

/** Extract per-page text with pdfjs-dist (maintained; page refs preserved). */
async function parsePages(buf: Buffer): Promise<string[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const data = new Uint8Array(buf);
  const doc = await pdfjs.getDocument({ data, isEvalSupported: false, useSystemFonts: true }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const tc = await page.getTextContent();
    pages.push(tc.items.map((it) => ("str" in it ? it.str : "")).join(" "));
  }
  await doc.destroy();
  return pages;
}

/** Build a set of existing titles in a project for duplicate detection. */
async function existingTitles(projectId: string): Promise<Set<string>> {
  const [tasks, raid, decisions, milestones] = await Promise.all([
    prisma.task.findMany({ where: { projectId }, select: { title: true } }),
    prisma.raidItem.findMany({ where: { projectId }, select: { title: true } }),
    prisma.decision.findMany({ where: { projectId }, select: { title: true } }),
    prisma.milestone.findMany({ where: { projectId }, select: { name: true } }),
  ]);
  const s = new Set<string>();
  for (const t of tasks) s.add(t.title.toLowerCase());
  for (const r of raid) s.add(r.title.toLowerCase());
  for (const d of decisions) s.add(d.title.toLowerCase());
  for (const m of milestones) s.add(m.name.toLowerCase());
  return s;
}

export type UploadResult = {
  documentId: string;
  pageCount: number;
  itemCount: number;
};

export async function uploadAndExtract(
  actorUserId: string,
  file: { buffer: Buffer; fileName: string },
  projectId: string,
): Promise<UploadResult> {
  if (!isPdf(file.buffer)) {
    throw new Error("Invalid file: not a PDF (missing %PDF header).");
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const storageName = `${randomUUID()}.pdf`;
  const storagePath = path.join(UPLOAD_DIR, storageName);
  await fs.writeFile(storagePath, file.buffer);

  let pages: string[] = [];
  let status = "EXTRACTED";
  try {
    pages = await parsePages(file.buffer);
  } catch {
    status = "FAILED";
  }

  const fullText = pages.join("\n");
  const candidates = status === "EXTRACTED" ? extractFromPages(pages) : [];
  const dupSet = await existingTitles(projectId);

  const doc = await prisma.document.create({
    data: {
      projectId,
      fileName: file.fileName,
      storagePath: path.join("uploads", storageName),
      pageCount: pages.length,
      reportingPeriod: detectReportingPeriod(fullText),
      status,
      uploadedByUserId: actorUserId,
    },
  });

  if (candidates.length > 0) {
    await prisma.extractedInformation.createMany({
      data: candidates.map((c) => {
        const title = (c.fields.title ?? c.fields.name ?? c.fields.description ?? "").toLowerCase();
        const duplicate = title ? dupSet.has(title) : false;
        return {
          documentId: doc.id,
          pageNumber: c.pageNumber ?? null,
          itemType: c.itemType,
          rawSnippet: c.rawSnippet,
          parsedPayload: JSON.stringify({ ...c.fields, confidence: c.confidence, duplicate }),
          confidence: c.confidence,
          needsReview: c.needsReview || duplicate,
        };
      }),
    });
  }

  await recordAudit({
    actorUserId,
    action: "CREATE",
    entityType: "Document",
    entityId: doc.id,
    after: { fileName: doc.fileName, pageCount: doc.pageCount, items: candidates.length, status },
    sourceType: "PDF",
    sourceRef: `${doc.fileName}`,
  });

  return { documentId: doc.id, pageCount: pages.length, itemCount: candidates.length };
}

export async function listDocuments(limit = 50) {
  return prisma.document.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { project: { select: { code: true } }, _count: { select: { extracted: true } } },
  });
}

export async function getDocumentWithItems(id: string) {
  return prisma.document.findUnique({
    where: { id },
    include: {
      project: { select: { code: true } },
      extracted: { orderBy: [{ pageNumber: "asc" }, { createdAt: "asc" }] },
    },
  });
}

export function parseItemPayload(json: string): Record<string, unknown> {
  try {
    return JSON.parse(json);
  } catch {
    return {};
  }
}

export type { ExtractedCandidate };
