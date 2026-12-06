import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ConfirmationRequiredError, ReasonRequiredError, EditConflictError } from "@/lib/services/governance";

export type ActionResult<T = unknown> =
  | { ok: true; data?: T }
  | { ok: false; error: string; needsConfirm?: boolean; needsReason?: boolean; conflict?: boolean };

/**
 * Wraps a mutating server-action body: runs it, revalidates all pages, and maps
 * known errors (confirmation required, validation) to a structured result.
 */
export async function runAction<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    const data = await fn();
    revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (e) {
    if (e instanceof ConfirmationRequiredError) {
      return { ok: false, error: e.message, needsConfirm: true };
    }
    if (e instanceof ReasonRequiredError) {
      return { ok: false, error: e.message, needsReason: true };
    }
    if (e instanceof EditConflictError) {
      return { ok: false, error: e.message, conflict: true };
    }
    if (e instanceof z.ZodError) {
      return { ok: false, error: e.issues.map((i) => i.message).join("; ") };
    }
    const msg = e instanceof Error ? e.message : "Unexpected error";
    return { ok: false, error: msg };
  }
}
