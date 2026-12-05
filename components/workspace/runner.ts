"use client";

import type { ActionResult } from "@/lib/server/action-result";

/**
 * Runs a server action. If the action reports a HIGH-risk action that needs
 * explicit confirmation, prompts the user and retries with confirmed=true.
 * Returns an error string, or null on success (then refreshes).
 */
export async function runAction(
  call: (confirmed: boolean) => Promise<ActionResult>,
  refresh: () => void,
): Promise<string | null> {
  let res = await call(false);
  if (!res.ok && res.needsConfirm) {
    const proceed = window.confirm(
      `${res.error}\n\nThis is a HIGH-risk action and will be audited. Proceed?`,
    );
    if (!proceed) return null;
    res = await call(true);
  }
  if (!res.ok) return res.error;
  refresh();
  return null;
}
