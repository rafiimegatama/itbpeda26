# Data Model

**Project:** IT Business Partner Workspace — Enterprise Project Intelligence Platform
**Version:** 0.1 (Draft — pending approval)
**Date:** 2026-12-05

Defines every core entity: fields, primary keys (PK), foreign keys (FK), required vs nullable, and status enums. The model is relational (no single unstructured JSON field replacing core entities — DR-004). JSON columns appear only for genuinely free-form payloads (audit before/after snapshots, extracted-item raw payload, map node position) and are explicitly noted.

**Conventions:**
- All PKs are `id` (string, cuid/uuid).
- All entities carry `createdAt`, `updatedAt` (datetime), unless noted.
- `isApprovedBaseline` (boolean) marks records protected by HIGH-risk governance.
- Enum values are stored as strings (portable across SQLite/Postgres).

---

## Enums

| Enum | Values |
|------|--------|
| `ProjectCode` | `MDM` · `NDL` · `AIPL` · `MM` |
| `HealthStatus` | `ON_TRACK` · `AT_RISK` · `OFF_TRACK` · `NOT_STARTED` · `ON_HOLD` |
| `TaskStatus` | `TODO` · `IN_PROGRESS` · `BLOCKED` · `DONE` · `CANCELLED` |
| `MilestoneStatus` | `PLANNED` · `IN_PROGRESS` · `ACHIEVED` · `MISSED` · `AT_RISK` |
| `RaidType` | `RISK` · `ISSUE` · `ASSUMPTION` · `DEPENDENCY` |
| `RaidStatus` | `OPEN` · `MITIGATING` · `CLOSED` · `ACCEPTED` |
| `Severity` | `LOW` · `MEDIUM` · `HIGH` · `CRITICAL` |
| `DecisionStatus` | `PROPOSED` · `APPROVED` · `REJECTED` · `SUPERSEDED` |
| `ActionStatus` | `OPEN` · `IN_PROGRESS` · `DONE` · `CANCELLED` |
| `InitiativeStatus` | `NOT_STARTED` · `IN_PROGRESS` · `ON_HOLD` · `COMPLETED` · `CANCELLED` |
| `DataConfidence` | `CONFIRMED` · `ASSUMPTION` · `PLACEHOLDER` |
| `DocumentStatus` | `UPLOADED` · `EXTRACTING` · `EXTRACTED` · `REVIEWED` · `FAILED` |
| `SourceType` | `MANUAL` · `PDF` · `WHATSAPP` · `EXCEL` · `SYSTEM` |
| `RiskLevel` | `LOW` · `MEDIUM` · `HIGH` |
| `ApprovalStatus` | `PENDING` · `APPROVED` · `REJECTED` · `CHANGES_REQUESTED` · `APPLIED` |
| `ArchScope` | `PROJECT` · `INITIATIVE` · `AIPL_CONSOLIDATED` |
| `NodeCategory` | `SYSTEM` · `APPLICATION` · `DATABASE` · `API` · `INTEGRATION` · `INFRASTRUCTURE` · `VENDOR` · `DATAFLOW_TARGET` · `OTHER` |
| `NodeStatus` (EDA Map) | `PLANNED` · `IN_PROGRESS` · `AT_RISK` · `DONE` |
| `Criticality` (EDA Map) | `CRITICAL` · `HIGH` · `MODERATE` · `NON_CRITICAL` |
| `RelationshipType` | `DATA_FLOW` · `DEPENDENCY` · `INTEGRATION` · `API_CALL` · `HOSTS` · `OTHER` |
| `ReportType` | `PORTFOLIO_OVERVIEW` · `PROJECT_STATUS` · `PROJECT_PROGRESS` · `MILESTONE_TIMELINE` · `RAID_REVIEW` · `DECISION_ACTION` · `ARCH_LANDSCAPE` · `AIPL_CONSOLIDATED` · `INITIATIVE_REPORT` |
| `ReportStatus` | `DRAFT` · `PREVIEW` · `EXPORTED` · `PUBLISHED` |
| `UserRole` | `IT_BUSINESS_PARTNER` · `PROJECT_MANAGER` · `ANALYST` · `ARCHITECT` · `APPROVER` · `VIEWER` · `ADMIN` |
| `IntegrationStatus` | `NOT_CONNECTED` · `CONNECTED` · `ERROR` |

---

## Entities

### 1. Project
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| code | ProjectCode | ✔ | unique (MDM/NDL/AIPL/MM) |
| name | string | ✔ | |
| description | string | ✖ | placeholder allowed |
| health | HealthStatus | ✔ | default NOT_STARTED |
| progress | int (0–100) | ✔ | default 0 |
| ownerStakeholderId | string (FK→Stakeholder) | ✖ | PIC; change = HIGH |
| startDate | date | ✖ | |
| targetDate | date | ✖ | |
| isApprovedBaseline | boolean | ✔ | default false |
| createdAt/updatedAt | datetime | ✔ | |

### 2. Initiative
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| code | string | ✔ | unique; AIPL-001..AIPL-033 for AIPL |
| projectId | string (FK→Project) | ✔ | **every AIPL initiative FK→AIPL project (DR-002)** |
| name | string | ✖ | placeholder until supplied (DR-001) |
| description | string | ✖ | placeholder |
| status | InitiativeStatus | ✔ | default NOT_STARTED |
| progress | int (0–100) | ✔ | default 0 |
| ownerStakeholderId | string (FK→Stakeholder) | ✖ | |
| dataConfidence | DataConfidence | ✔ | default PLACEHOLDER |
| isApprovedBaseline | boolean | ✔ | default false |
| createdAt/updatedAt | datetime | ✔ | |

### 3. Task
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| projectId | string (FK→Project) | ✔ | |
| initiativeId | string (FK→Initiative) | ✖ | nullable (project-level tasks) |
| title | string | ✔ | |
| description | string | ✖ | |
| status | TaskStatus | ✔ | default TODO |
| ownerStakeholderId | string (FK→Stakeholder) | ✖ | PIC |
| dueDate | date | ✖ | |
| progress | int (0–100) | ✖ | |
| sourceType | SourceType | ✔ | default MANUAL |
| isApprovedBaseline | boolean | ✔ | default false |

### 4. Milestone
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| projectId | string (FK→Project) | ✔ | |
| initiativeId | string (FK→Initiative) | ✖ | nullable |
| name | string | ✔ | |
| dueDate | date | ✔ | change = MEDIUM/HIGH if baseline |
| status | MilestoneStatus | ✔ | default PLANNED |
| isApprovedBaseline | boolean | ✔ | default false |

### 5. ProjectStatus (periodic snapshot)
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| projectId | string (FK→Project) | ✔ | |
| periodLabel | string | ✔ | e.g. "2026-W49" |
| health | HealthStatus | ✔ | |
| progress | int (0–100) | ✔ | |
| summary | string | ✖ | |
| sourceType | SourceType | ✔ | |
| reportedAt | datetime | ✔ | |

### 6. ProgressUpdate (WhatsApp/manual intake)
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| projectId | string (FK→Project) | ✖ | may be inferred/null until confirmed |
| initiativeId | string (FK→Initiative) | ✖ | |
| rawText | text | ✔ | **source retained (DR-003)** |
| parsedPayload | json | ✔ | parsed structured items (intake buffer, not a core entity) |
| confidence | float | ✖ | |
| sourceType | SourceType | ✔ | WHATSAPP/MANUAL |
| createdByUserId | string (FK→User) | ✔ | |

### 7. Document
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| projectId | string (FK→Project) | ✖ | inferred/confirmed |
| fileName | string | ✔ | |
| storagePath | string | ✔ | |
| pageCount | int | ✖ | |
| reportingPeriod | string | ✖ | |
| status | DocumentStatus | ✔ | default UPLOADED |
| uploadedByUserId | string (FK→User) | ✔ | |

### 8. ExtractedInformation
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| documentId | string (FK→Document) | ✔ | |
| pageNumber | int | ✖ | **source page when available (DR-003, FR-DOC-005)**; null only if extractor cannot resolve a page — never fabricated. `documentId` is always retained regardless. |
| itemType | string | ✔ | milestone/task/status/progress/risk/issue/decision/action |
| rawSnippet | text | ✔ | |
| parsedPayload | json | ✔ | structured extracted fields (intake buffer) |
| confidence | float | ✖ | |
| needsReview | boolean | ✔ | default true if ambiguous |

### 9. Stakeholder
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| name | string | ✔ | |
| email | string | ✖ | |
| role | string | ✖ | business role label |
| organization | string | ✖ | |

### 10. ProjectAssignment (M:N Stakeholder↔Project)
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| projectId | string (FK→Project) | ✔ | |
| stakeholderId | string (FK→Stakeholder) | ✔ | |
| assignmentRole | string | ✔ | e.g. Sponsor/PIC/Contributor |
| isPrimaryPIC | boolean | ✔ | default false; change = HIGH |

### 11. Risk / 12. Issue / 13. Assumption / 14. Dependency → **RaidItem**
Modeled as one table `RaidItem` discriminated by `type` (RaidType), preserving all four as distinct typed records (not a blob).
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| projectId | string (FK→Project) | ✔ | |
| initiativeId | string (FK→Initiative) | ✖ | |
| type | RaidType | ✔ | RISK/ISSUE/ASSUMPTION/DEPENDENCY |
| title | string | ✔ | |
| description | string | ✖ | |
| severity | Severity | ✖ | |
| likelihood | Severity | ✖ | risks |
| status | RaidStatus | ✔ | default OPEN |
| ownerStakeholderId | string (FK→Stakeholder) | ✖ | |
| dueDate | date | ✖ | |
| sourceType | SourceType | ✔ | default MANUAL |
| dependsOnEntityType | string | ✖ | for DEPENDENCY linkage |
| dependsOnEntityId | string | ✖ | |
| **archNodeId** | string (FK→ArchitectureNode) | ✖ | EDA Map: RAID attached to an architecture node |
| **mitigation** | string | ✖ | EDA Map |

### 15. Decision
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| projectId | string (FK→Project) | ✔ | |
| initiativeId | string (FK→Initiative) | ✖ | |
| title | string | ✔ | |
| context | text | ✖ | |
| outcome | text | ✖ | |
| status | DecisionStatus | ✔ | default PROPOSED |
| decidedByStakeholderId | string (FK→Stakeholder) | ✖ | |
| decidedAt | date | ✖ | |
| isApprovedBaseline | boolean | ✔ | default false |

### 16. ActionItem
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| projectId | string (FK→Project) | ✔ | |
| initiativeId | string (FK→Initiative) | ✖ | |
| decisionId | string (FK→Decision) | ✖ | optional link |
| description | string | ✔ | |
| ownerStakeholderId | string (FK→Stakeholder) | ✖ | |
| dueDate | date | ✖ | |
| status | ActionStatus | ✔ | default OPEN |
| sourceType | SourceType | ✔ | default MANUAL |

### 17. ArchitectureNode
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| scopeType | ArchScope | ✔ | PROJECT/INITIATIVE/AIPL_CONSOLIDATED |
| projectId | string (FK→Project) | ✖ | req when scopeType=PROJECT |
| initiativeId | string (FK→Initiative) | ✖ | req when scopeType=INITIATIVE |
| label | string | ✔ | |
| category | NodeCategory | ✔ | default OTHER |
| description | string | ✖ | notes |
| vendor | string | ✖ | no invented values (FR-ARC-010) |
| dataConfidence | DataConfidence | ✔ | default PLACEHOLDER |
| positionX | float | ✔ | canvas layout |
| positionY | float | ✔ | |
| **parentId** | string (FK→ArchitectureNode, self) | ✖ | EDA Map (Phase 4); null = top-level surrounding; project root is virtual (derived from Project, not stored) |
| **status** | NodeStatus | ✖ | PLANNED/IN_PROGRESS/AT_RISK/DONE |
| **criticality** | Criticality | ✖ | CRITICAL/HIGH/MODERATE/NON_CRITICAL |
| **ownerStakeholderId** | string (FK→Stakeholder) | ✖ | PIC; change-when-filled = HIGH |
| **targetDate** | datetime | ✖ | |
| **baselineDate** | datetime | ✖ | first target; does not move with target; change = HIGH |
| **isPinned** | boolean | ✔ | default false; manual position; move = no audit |

### 18. ArchitectureRelationship
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| sourceNodeId | string (FK→ArchitectureNode) | ✔ | source → target = "source influences target" |
| targetNodeId | string (FK→ArchitectureNode) | ✔ | may be in a different project (cross-project dependency) |
| type | RelationshipType | ✔ | DEPENDENCY for EDA deps |
| label | string | ✖ | |
| dataConfidence | DataConfidence | ✔ | default PLACEHOLDER |
| *(unique)* | (sourceNodeId, targetNodeId, type) | ✔ | no duplicate links; self-link blocked in service |

### 19. ApprovalRequest
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| entityType | string | ✔ | target entity name |
| entityId | string | ✖ | null for CREATE |
| action | string | ✔ | CREATE/UPDATE/DELETE/PUBLISH |
| riskLevel | RiskLevel | ✔ | |
| beforeSnapshot | json | ✖ | current value snapshot |
| afterSnapshot | json | ✔ | proposed value |
| sourceType | SourceType | ✔ | |
| sourceRef | string | ✖ | documentId+page / progressUpdateId / excel file |
| status | ApprovalStatus | ✔ | default PENDING |
| requestedByUserId | string (FK→User) | ✔ | |
| decidedByUserId | string (FK→User) | ✖ | |
| decidedAt | datetime | ✖ | |

### 20. AuditLog (append-only)
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| actorUserId | string (FK→User) | ✔ | |
| action | string | ✔ | |
| entityType | string | ✔ | |
| entityId | string | ✖ | |
| beforeSnapshot | json | ✖ | |
| afterSnapshot | json | ✖ | |
| sourceType | SourceType | ✔ | |
| sourceRef | string | ✖ | |
| approvalRequestId | string (FK→ApprovalRequest) | ✖ | |
| createdAt | datetime | ✔ | no updatedAt (immutable) |

### 21. Report
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| type | ReportType | ✔ | |
| scopeType | string | ✔ | PORTFOLIO/PROJECT/INITIATIVE |
| scopeId | string | ✖ | project/initiative id |
| periodLabel | string | ✖ | |
| templateKey | string | ✔ | |
| status | ReportStatus | ✔ | default DRAFT |
| filePathPptx | string | ✖ | |
| filePathPdf | string | ✖ | |
| generatedByUserId | string (FK→User) | ✔ | |
| publishedAt | datetime | ✖ | PUBLISH = HIGH |

### 22. IntegrationConfiguration
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| key | string | ✔ | e.g. EXCEL / SHAREPOINT / GRAPH / N8N |
| status | IntegrationStatus | ✔ | default NOT_CONNECTED |
| lastImportAt | datetime | ✖ | |
| lastExportAt | datetime | ✖ | |
| lastFileName | string | ✖ | |
| lastVersion | string | ✖ | |
| configPayload | json | ✖ | non-secret config only; **no credentials in DB/source** |

### 24. ProjectBudget (EDA Map, Phase 4)
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| projectId | string (FK→Project) | ✔ | unique (one budget per project) |
| plannedAmount | float | ✖ | Rp juta by default |
| actualAmount | float | ✖ | Rp juta |
| unit | string | ✔ | default IDR_JUTA |
| dataConfidence | DataConfidence | ✔ | default PLACEHOLDER |

### 23. User
| Field | Type | Req | Notes |
|-------|------|-----|-------|
| id | string (PK) | ✔ | |
| email | string | ✔ | unique |
| name | string | ✔ | |
| role | UserRole | ✔ | default VIEWER |
| isActive | boolean | ✔ | default true |

> Note: entity count is 23 logical entities. Risk/Issue/Assumption/Dependency are unified in `RaidItem` with a `type` discriminator — all four remain first-class typed records (satisfies the "cover at minimum" list without a blob).

---

## Integrity & Governance Rules in the Model

1. `Initiative.projectId` for AIPL rows must reference the AIPL project (DR-002) — enforced in seed + service validation.
2. Exactly 33 `Initiative` rows with `code` AIPL-001..AIPL-033 (FR-PPM-002) — enforced in seed + a validation check.
3. `isApprovedBaseline = true` → UPDATE/DELETE requires HIGH approval.
4. `ProgressUpdate.rawText` is NOT NULL (source always retained). `ExtractedInformation.pageNumber` is stored **when available** and may be null if the extractor cannot resolve a page, but `ExtractedInformation.documentId` is always NOT NULL — the source document is never lost (DR-003).
5. JSON columns (`parsedPayload`, `beforeSnapshot`, `afterSnapshot`, `configPayload`, node position) are supplementary, never a substitute for the relational entities (DR-004).
6. Credentials are never stored in `configPayload` or source — environment only (FR-SEC-002/006).
