"use server";

import { getCurrentUser } from "@/lib/auth/current-user";
import { runAction, type ActionResult } from "@/lib/server/action-result";
import { applyProposal, rejectProposal } from "@/lib/services/approval";

async function actorId() {
  return (await getCurrentUser()).id;
}

export async function approveAction(
  id: string,
  editedPayload?: Record<string, unknown>,
  confirmed = false,
): Promise<ActionResult> {
  return runAction(async () => applyProposal(await actorId(), id, { confirmed, editedPayload }));
}

export async function rejectAction(id: string): Promise<ActionResult> {
  return runAction(async () => rejectProposal(await actorId(), id));
}
