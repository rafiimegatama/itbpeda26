"use server";

import { getCurrentUser } from "@/lib/auth/current-user";
import { runAction, type ActionResult } from "@/lib/server/action-result";
import { uploadAndExtract } from "@/lib/services/document";
import { createProgressUpdate } from "@/lib/services/whatsapp";
import { createProposal, type ProposalEntity } from "@/lib/services/approval";
import type { ItemType, ExtractedCandidate } from "@/lib/services/extraction";

async function actorId() {
  return (await getCurrentUser()).id;
}

const ENTITY_BY_ITEM: Record<ItemType, ProposalEntity> = {
  task: "Task",
  milestone: "Milestone",
  risk: "RaidItem",
  issue: "RaidItem",
  decision: "Decision",
  action: "ActionItem",
  status: "ProjectStatus",
};

/** Upload a PDF, extract, persist Document + ExtractedInformation. */
export async function uploadPdfAction(formData: FormData): Promise<ActionResult<{ documentId: string; itemCount: number }>> {
  return runAction(async () => {
    const file = formData.get("pdf");
    const projectId = String(formData.get("projectId") ?? "");
    if (!(file instanceof File)) throw new Error("No file provided.");
    if (!projectId) throw new Error("Select a target project.");
    if (file.size === 0) throw new Error("Empty file.");
    if (file.size > 20 * 1024 * 1024) throw new Error("File too large (max 20MB).");
    const buffer = Buffer.from(await file.arrayBuffer());
    const res = await uploadAndExtract(await actorId(), { buffer, fileName: file.name }, projectId);
    return { documentId: res.documentId, itemCount: res.itemCount };
  });
}

/** Parse pasted WhatsApp text into a ProgressUpdate with structured candidates. */
export async function parseWhatsappAction(rawText: string, projectId?: string): Promise<ActionResult<{ id: string; items: ExtractedCandidate[]; messageCount: number }>> {
  return runAction(async () => {
    if (!rawText.trim()) throw new Error("Paste some text first.");
    const res = await createProgressUpdate(await actorId(), rawText, projectId || undefined);
    return { id: res.id, items: res.items, messageCount: res.messageCount };
  });
}

/**
 * Submit one extracted/parsed item as a PENDING proposal (does NOT apply it;
 * it enters the Approval Queue for human approval).
 */
export async function proposeItemAction(input: {
  itemType: ItemType;
  projectId: string;
  fields: Record<string, string | undefined>;
  sourceType: "PDF" | "WHATSAPP";
  sourceRef?: string | null;
}): Promise<ActionResult> {
  return runAction(async () => {
    const entityType = ENTITY_BY_ITEM[input.itemType];
    const after: Record<string, unknown> = { projectId: input.projectId, ...input.fields };
    if (entityType === "RaidItem") after.type = input.itemType === "issue" ? "ISSUE" : "RISK";
    await createProposal(await actorId(), {
      entityType,
      afterSnapshot: after,
      sourceType: input.sourceType,
      sourceRef: input.sourceRef ?? null,
      riskLevel: "MEDIUM",
    });
  });
}
