# Approval Policy

**Project:** IT Business Partner Workspace — Enterprise Project Intelligence Platform
**Version:** 0.1 (Draft — pending approval)
**Date:** 2026-12-05

Defines the controlled-autonomy policy: which operations are LOW / MEDIUM / HIGH risk, how each is handled, and how the policy is configured. Implements FR-GOV-001..008.

---

## 1. Core Rules

1. **LOW** operations may run automatically but their output is a **proposal/draft** — they never commit changes to approved data.
2. **MEDIUM** operations **require review** and are routed to the Approval Queue. They may be auto-applied **only** if the configurable policy explicitly enables auto-apply for that operation; the default is manual review.
3. **HIGH** operations **always require explicit human approval** and can never be auto-applied.
4. The system **never reports a proposed action as completed** (FR-GOV-005).
5. Every applied MEDIUM/HIGH change writes an immutable audit entry (FR-GOV-006).

---

## 2. Operation Classification

### LOW RISK (proposal / draft only)
| Operation | Handling |
|-----------|----------|
| Extracting information from PDF | Produces `ExtractedInformation` proposals |
| Parsing WhatsApp text | Produces parsed proposals |
| Drafting summaries | Draft output only |
| Classifying documents | Metadata suggestion |
| Preparing proposed task updates | Queued as proposal |
| Generating draft reports | `Report.status = DRAFT/PREVIEW` |
| Exporting Excel / viewing data | Read/export, no data mutation |

### MEDIUM RISK (requires review; auto-apply only if configured)
| Operation | Handling |
|-----------|----------|
| Updating task status | ApprovalRequest (UPDATE) |
| Changing milestone dates (non-baseline) | ApprovalRequest (UPDATE) |
| Modifying progress values | ApprovalRequest (UPDATE) |
| Updating project health | ApprovalRequest (UPDATE) |
| Creating/modifying architecture nodes & relationships | ApprovalRequest (CREATE/UPDATE) |
| Creating/updating RAID, decisions, action items (non-approved) | ApprovalRequest (CREATE/UPDATE) |
| Applying PDF/WhatsApp proposed changes to non-baseline records | ApprovalRequest (UPDATE) |
| Excel import (applying) | ApprovalRequest (UPDATE) |

### HIGH RISK (always explicit approval; never auto-applied)
| Operation | Handling |
|-----------|----------|
| Deleting project data | ApprovalRequest (DELETE) + explicit confirm |
| Overwriting approved records / baselines | ApprovalRequest (UPDATE) + explicit confirm |
| Changing ownership / PIC | ApprovalRequest (UPDATE) + explicit confirm |
| Changing approved baselines (`isApprovedBaseline=true`) | ApprovalRequest (UPDATE) + explicit confirm |
| Publishing / distributing reports | ApprovalRequest (PUBLISH) + explicit confirm |
| Changing integration credentials / permissions | ApprovalRequest (UPDATE) + explicit confirm |
| Changing the approval policy itself | ApprovalRequest (UPDATE) + explicit confirm |
| Deleting referenced records (dependencies/links) | ApprovalRequest (DELETE) + explicit confirm |

---

## 3. Approval Flow

```
operation requested
   → approvalService.classify(operation) → riskLevel
   → permission check (SECURITY_AND_ACCESS_CONTROL.md)
   → LOW    : produce proposal/draft (no commit to approved data)
   → MEDIUM : if policy.autoApply[op]==true AND actor has rights → apply + audit
              else → create ApprovalRequest(PENDING)
   → HIGH   : create ApprovalRequest(PENDING) — never auto-apply
   → Approver decides: APPROVED → apply + audit (+ link approvalRequestId)
                       CHANGES_REQUESTED → back to requester
                       REJECTED → discard + audit rejection
```

State is honest at every stage: an item in `PENDING` is reported as *pending*, not done.

---

## 4. Configurable Policy Model

Stored as configuration (editable only via HIGH-risk Settings change):

```jsonc
{
  "autoApply": {
    "task.status.update": false,
    "milestone.date.update": false,
    "progress.update": false,
    "health.update": false,
    "architecture.node.upsert": false,
    "architecture.relationship.upsert": false,
    "raid.upsert": false,
    "decision.upsert": false,
    "excel.import.apply": false
  },
  "requireApproverRoleForHigh": true,
  "defaultReviewForMedium": true
}
```

- Any key not present defaults to **review required** (safe default).
- `HIGH` operations are **not** present in `autoApply` and cannot be enabled there.
- Changing this configuration is itself a HIGH-risk operation.

---

## 5. Approval Request Lifecycle

| Status | Meaning |
|--------|---------|
| `PENDING` | Awaiting reviewer decision |
| `CHANGES_REQUESTED` | Returned to requester for edit |
| `REJECTED` | Declined; no data change; rejection audited |
| `APPROVED` | Decision made; apply step pending/executing |
| `APPLIED` | Change committed; audit entry + link created |

---

## 6. Audit Linkage

On `APPLIED`, `approvalService` calls `auditService.record(...)` with `approvalRequestId`, `beforeSnapshot`, `afterSnapshot`, `sourceType`, and `sourceRef`. This guarantees every governed change is both approved and auditable (FR-GOV-006, DR-003).

---

## 7. Guarantees Summary

- No approved baseline changes without explicit HIGH approval.
- No MEDIUM change auto-applies unless explicitly configured.
- No LOW operation commits to approved data.
- No simulated external sync; integration status reflects reality.
- No "completed" status for anything still pending.
