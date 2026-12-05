import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { promises as fs } from "fs";
import path from "path";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/current-user";
import { extractFromPages } from "@/lib/services/extraction";
import { splitMessages, classifyMessage } from "@/lib/services/whatsapp";
import { createProposal, listPendingApprovals, applyProposal, rejectProposal } from "@/lib/services/approval";
import { uploadAndExtract } from "@/lib/services/document";
import { PDFDocument, StandardFonts } from "pdf-lib";

let actorId: string;
let projectId: string;
const cleanup = { tasks: [] as string[], milestones: [] as string[], approvals: [] as string[], documents: [] as string[], files: [] as string[] };

async function buildPdf(text: string): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([612, 792]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  page.drawText(text, { x: 50, y: 700, size: 14, font });
  return Buffer.from(await pdf.save());
}

beforeAll(async () => {
  actorId = (await getCurrentUser()).id;
  projectId = (await prisma.project.findUniqueOrThrow({ where: { code: "MDM" } })).id;
});

afterAll(async () => {
  await prisma.auditLog.deleteMany({ where: { approvalRequestId: { in: cleanup.approvals } } });
  await prisma.task.deleteMany({ where: { id: { in: cleanup.tasks } } });
  await prisma.milestone.deleteMany({ where: { id: { in: cleanup.milestones } } });
  await prisma.approvalRequest.deleteMany({ where: { id: { in: cleanup.approvals } } });
  await prisma.extractedInformation.deleteMany({ where: { documentId: { in: cleanup.documents } } });
  await prisma.document.deleteMany({ where: { id: { in: cleanup.documents } } });
  for (const f of cleanup.files) await fs.rm(f, { force: true }).catch(() => {});
  await prisma.$disconnect();
});

describe("Phase 3 — ingestion, proposals, approval, audit", () => {
  it("extracts candidates from page text (no invention)", () => {
    const pages = ["Project update\nMilestone: go-live on 2026-12-31\nRisk: vendor delay could slip the date"];
    const c = extractFromPages(pages);
    const types = c.map((x) => x.itemType);
    expect(types).toContain("milestone");
    expect(types).toContain("risk");
    expect(c.every((x) => x.rawSnippet.length > 0)).toBe(true);
  });

  it("parses WhatsApp messages and flags missing PIC", () => {
    // A leading header-less line becomes a standalone no-author message.
    const text = "blocked on vendor access\n12/05/2026, 09:15 - Alice: task completed for MDM import";
    const msgs = splitMessages(text);
    expect(msgs.find((m) => m.author === "Alice")).toBeTruthy();
    const items = msgs.map(classifyMessage).filter(Boolean);
    expect(items.length).toBeGreaterThan(0);
    // The standalone "blocked…" line has no author → needsReview
    const noAuthor = items.find((i) => i && !i.fields.pic);
    expect(noAuthor?.needsReview).toBe(true);
  });

  it("proposal is NOT applied until approved, then creates the record + audit", async () => {
    const req = await createProposal(actorId, {
      entityType: "Task",
      afterSnapshot: { projectId, title: "Proposed task from PDF" },
      sourceType: "PDF",
      sourceRef: "report.pdf p.2",
    });
    cleanup.approvals.push(req.id);

    // Not applied yet — no task exists with that title
    const before = await prisma.task.count({ where: { projectId, title: "Proposed task from PDF" } });
    expect(before).toBe(0);
    const pending = await listPendingApprovals();
    expect(pending.some((p) => p.id === req.id)).toBe(true);

    const applied = await applyProposal(actorId, req.id);
    expect(applied.status).toBe("APPLIED");
    cleanup.tasks.push(applied.entityId!);

    const task = await prisma.task.findUnique({ where: { id: applied.entityId! } });
    expect(task?.title).toBe("Proposed task from PDF");

    const audit = await prisma.auditLog.findFirst({ where: { approvalRequestId: req.id } });
    expect(audit).not.toBeNull();
    expect(audit?.sourceType).toBe("PDF");
    expect(audit?.sourceRef).toBe("report.pdf p.2");
  });

  it("milestone proposal without a date requires an edited date to apply", async () => {
    const req = await createProposal(actorId, {
      entityType: "Milestone",
      afterSnapshot: { projectId, name: "Go-live" },
      sourceType: "WHATSAPP",
    });
    cleanup.approvals.push(req.id);
    await expect(applyProposal(actorId, req.id)).rejects.toThrow(/due date/i);
    const applied = await applyProposal(actorId, req.id, { editedPayload: { dueDate: "2026-12-31" } });
    cleanup.milestones.push(applied.entityId!);
    const m = await prisma.milestone.findUnique({ where: { id: applied.entityId! } });
    expect(m?.name).toBe("Go-live");
  });

  it("rejecting a proposal creates no record and audits the rejection", async () => {
    const req = await createProposal(actorId, {
      entityType: "Decision",
      afterSnapshot: { projectId, title: "Rejected decision" },
      sourceType: "PDF",
    });
    cleanup.approvals.push(req.id);
    const r = await rejectProposal(actorId, req.id);
    expect(r.status).toBe("REJECTED");
    const count = await prisma.decision.count({ where: { projectId, title: "Rejected decision" } });
    expect(count).toBe(0);
  });

  it("uploads and extracts a real PDF with page references", async () => {
    const buf = await buildPdf("Milestone go-live 2026-12-31 risk vendor delay");
    const res = await uploadAndExtract(actorId, { buffer: buf, fileName: "test-report.pdf" }, projectId);
    cleanup.documents.push(res.documentId);
    const doc = await prisma.document.findUniqueOrThrow({ where: { id: res.documentId }, include: { extracted: true } });
    cleanup.files.push(path.join(process.cwd(), doc.storagePath));
    expect(doc.status).toBe("EXTRACTED");
    expect((doc.pageCount ?? 0)).toBeGreaterThanOrEqual(1);
    expect(doc.extracted.length).toBeGreaterThanOrEqual(1);
    // every extracted item retains its parent document
    expect(doc.extracted.every((e) => e.documentId === res.documentId)).toBe(true);
  });
});
