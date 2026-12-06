/**
 * Governance helpers for Phase 2 CRUD (see docs/APPROVAL_POLICY.md,
 * docs/SECURITY_AND_ACCESS_CONTROL.md).
 *
 * Phase 2 scope: authenticated direct edits by the operator are applied and
 * AUDITED. HIGH-risk destructive actions (deleting an approved baseline or a
 * referenced record) require an explicit confirmation flag. The full Approval
 * Queue that intercepts MEDIUM/HIGH *proposals* from PDF/WhatsApp ingestion is
 * built in Phase 3; this module centralizes the rules both phases share.
 */

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";

/** Raised when a HIGH-risk action is attempted without explicit confirmation. */
export class ConfirmationRequiredError extends Error {
  constructor(public reason: string) {
    super(`Explicit confirmation required: ${reason}`);
    this.name = "ConfirmationRequiredError";
  }
}

/** Raised when a referenced record cannot be deleted. */
export class ReferentialIntegrityError extends Error {
  constructor(public reason: string) {
    super(reason);
    this.name = "ReferentialIntegrityError";
  }
}

/** Raised when a change needs a mandatory reason that was not supplied. */
export class ReasonRequiredError extends Error {
  constructor(public field: string) {
    super(`A reason is required to change ${field}.`);
    this.name = "ReasonRequiredError";
  }
}

/** Raised when the record changed since it was loaded (optimistic lock). */
export class EditConflictError extends Error {
  constructor() {
    super("This record changed since you loaded it. Reload and try again.");
    this.name = "EditConflictError";
  }
}

/**
 * Guard a delete. HIGH risk (approved baseline OR referenced by other records)
 * requires `confirmed === true`. MEDIUM/LOW deletes proceed.
 */
export function guardDelete(opts: {
  isApprovedBaseline?: boolean;
  referenceCount?: number;
  confirmed?: boolean;
}): RiskLevel {
  const high = Boolean(opts.isApprovedBaseline) || (opts.referenceCount ?? 0) > 0;
  if (high && !opts.confirmed) {
    throw new ConfirmationRequiredError(
      opts.isApprovedBaseline
        ? "record is an approved baseline"
        : "record is referenced by other records",
    );
  }
  return high ? "HIGH" : "MEDIUM";
}

/**
 * Guard an update to an approved baseline — HIGH risk, needs confirmation.
 */
export function guardBaselineUpdate(opts: {
  isApprovedBaseline?: boolean;
  confirmed?: boolean;
}): RiskLevel {
  if (opts.isApprovedBaseline && !opts.confirmed) {
    throw new ConfirmationRequiredError("record is an approved baseline");
  }
  return opts.isApprovedBaseline ? "HIGH" : "MEDIUM";
}
