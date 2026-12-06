# Entity Relationship Diagram (ERD)

**Project:** IT Business Partner Workspace — Enterprise Project Intelligence Platform
**Version:** 0.1 (Draft — pending approval)
**Date:** 2026-12-05

Companion to `DATA_MODEL.md`. Diagram uses Mermaid `erDiagram` syntax (renders in any Mermaid-aware viewer). Relationships, PKs, and FKs are shown; field details live in `DATA_MODEL.md`.

---

## 1. Relationship Summary

| Parent | Child | Cardinality | FK |
|--------|-------|-------------|----|
| Project | Initiative | 1 : N | Initiative.projectId |
| Project | Task | 1 : N | Task.projectId |
| Initiative | Task | 1 : N (optional) | Task.initiativeId |
| Project | Milestone | 1 : N | Milestone.projectId |
| Initiative | Milestone | 1 : N (optional) | Milestone.initiativeId |
| Project | ProjectStatus | 1 : N | ProjectStatus.projectId |
| Project | ProgressUpdate | 1 : N (optional) | ProgressUpdate.projectId |
| Project | Document | 1 : N (optional) | Document.projectId |
| Document | ExtractedInformation | 1 : N | ExtractedInformation.documentId |
| Project | RaidItem | 1 : N | RaidItem.projectId |
| Project | Decision | 1 : N | Decision.projectId |
| Decision | ActionItem | 1 : N (optional) | ActionItem.decisionId |
| Project | ActionItem | 1 : N | ActionItem.projectId |
| Stakeholder | ProjectAssignment | 1 : N | ProjectAssignment.stakeholderId |
| Project | ProjectAssignment | 1 : N | ProjectAssignment.projectId |
| Stakeholder | Project (owner/PIC) | 1 : N (optional) | Project.ownerStakeholderId |
| Project | ArchitectureNode | 1 : N (scope=PROJECT) | ArchitectureNode.projectId |
| Initiative | ArchitectureNode | 1 : N (scope=INITIATIVE) | ArchitectureNode.initiativeId |
| ArchitectureNode | ArchitectureNode (self) | 1 : N (EDA tree) | ArchitectureNode.parentId |
| Stakeholder | ArchitectureNode (owner/PIC) | 1 : N (optional) | ArchitectureNode.ownerStakeholderId |
| ArchitectureNode | RaidItem | 1 : N (optional) | RaidItem.archNodeId |
| Project | ProjectBudget | 1 : 1 (optional) | ProjectBudget.projectId (unique) |
| ArchitectureNode | ArchitectureRelationship (source) | 1 : N | ArchitectureRelationship.sourceNodeId |
| ArchitectureNode | ArchitectureRelationship (target) | 1 : N | ArchitectureRelationship.targetNodeId |
| User | ApprovalRequest (requester) | 1 : N | ApprovalRequest.requestedByUserId |
| User | ApprovalRequest (decider) | 1 : N (optional) | ApprovalRequest.decidedByUserId |
| ApprovalRequest | AuditLog | 1 : N (optional) | AuditLog.approvalRequestId |
| User | AuditLog | 1 : N | AuditLog.actorUserId |
| User | Document / ProgressUpdate / Report | 1 : N | *.*ByUserId |

**Key governance relationships:**
- Every `Initiative` with an AIPL code references the AIPL `Project` (DR-002).
- `ExtractedInformation` always references its `Document` and carries a `pageNumber` (DR-003).
- `ApprovalRequest` and `AuditLog` reference the originating `sourceRef` (document+page / progressUpdate / excel file).

---

## 2. Mermaid ER Diagram

```mermaid
erDiagram
    USER ||--o{ APPROVAL_REQUEST : "requests/decides"
    USER ||--o{ AUDIT_LOG : "acts"
    USER ||--o{ DOCUMENT : "uploads"
    USER ||--o{ PROGRESS_UPDATE : "creates"
    USER ||--o{ REPORT : "generates"

    PROJECT ||--o{ INITIATIVE : "has"
    PROJECT ||--o{ TASK : "has"
    PROJECT ||--o{ MILESTONE : "has"
    PROJECT ||--o{ PROJECT_STATUS : "snapshots"
    PROJECT ||--o{ PROGRESS_UPDATE : "receives"
    PROJECT ||--o{ DOCUMENT : "receives"
    PROJECT ||--o{ RAID_ITEM : "tracks"
    PROJECT ||--o{ DECISION : "logs"
    PROJECT ||--o{ ACTION_ITEM : "owns"
    PROJECT ||--o{ PROJECT_ASSIGNMENT : "staffed_by"
    PROJECT ||--o{ ARCHITECTURE_NODE : "scope_project"

    INITIATIVE ||--o{ TASK : "has"
    INITIATIVE ||--o{ MILESTONE : "has"
    INITIATIVE ||--o{ RAID_ITEM : "tracks"
    INITIATIVE ||--o{ DECISION : "logs"
    INITIATIVE ||--o{ ACTION_ITEM : "owns"
    INITIATIVE ||--o{ ARCHITECTURE_NODE : "scope_initiative"

    STAKEHOLDER ||--o{ PROJECT_ASSIGNMENT : "assigned"
    STAKEHOLDER ||--o{ PROJECT : "owns_pic"
    STAKEHOLDER ||--o{ TASK : "pic"
    STAKEHOLDER ||--o{ RAID_ITEM : "owns"
    STAKEHOLDER ||--o{ DECISION : "decides"
    STAKEHOLDER ||--o{ ACTION_ITEM : "owns"

    DOCUMENT ||--o{ EXTRACTED_INFORMATION : "yields"
    DECISION ||--o{ ACTION_ITEM : "generates"

    ARCHITECTURE_NODE ||--o{ ARCHITECTURE_RELATIONSHIP : "source"
    ARCHITECTURE_NODE ||--o{ ARCHITECTURE_RELATIONSHIP : "target"
    ARCHITECTURE_NODE ||--o{ ARCHITECTURE_NODE : "parent_of (EDA tree)"
    ARCHITECTURE_NODE ||--o{ RAID_ITEM : "eda_raid"
    STAKEHOLDER ||--o{ ARCHITECTURE_NODE : "pic"
    PROJECT ||--o| PROJECT_BUDGET : "has"

    APPROVAL_REQUEST ||--o{ AUDIT_LOG : "produces"

    PROJECT {
        string id PK
        string code "MDM/NDL/AIPL/MM unique"
        string name
        string health
        int progress
        string ownerStakeholderId FK
        bool isApprovedBaseline
    }
    INITIATIVE {
        string id PK
        string code "AIPL-001..033"
        string projectId FK
        string name "placeholder"
        string status
        int progress
        string dataConfidence
    }
    TASK {
        string id PK
        string projectId FK
        string initiativeId FK
        string title
        string status
        string ownerStakeholderId FK
        string sourceType
    }
    MILESTONE {
        string id PK
        string projectId FK
        string initiativeId FK
        string name
        date dueDate
        string status
    }
    PROJECT_STATUS {
        string id PK
        string projectId FK
        string periodLabel
        string health
        int progress
    }
    PROGRESS_UPDATE {
        string id PK
        string projectId FK
        string initiativeId FK
        text rawText "source retained"
        json parsedPayload
        string createdByUserId FK
    }
    DOCUMENT {
        string id PK
        string projectId FK
        string fileName
        string storagePath
        string status
        string uploadedByUserId FK
    }
    EXTRACTED_INFORMATION {
        string id PK
        string documentId FK
        int pageNumber "source page"
        string itemType
        json parsedPayload
        bool needsReview
    }
    STAKEHOLDER {
        string id PK
        string name
        string email
        string role
    }
    PROJECT_ASSIGNMENT {
        string id PK
        string projectId FK
        string stakeholderId FK
        string assignmentRole
        bool isPrimaryPIC
    }
    RAID_ITEM {
        string id PK
        string projectId FK
        string initiativeId FK
        string type "RISK/ISSUE/ASSUMPTION/DEPENDENCY"
        string title
        string status
        string severity
    }
    DECISION {
        string id PK
        string projectId FK
        string initiativeId FK
        string title
        string status
        bool isApprovedBaseline
    }
    ACTION_ITEM {
        string id PK
        string projectId FK
        string decisionId FK
        string description
        string status
    }
    ARCHITECTURE_NODE {
        string id PK
        string scopeType "PROJECT/INITIATIVE/AIPL_CONSOLIDATED"
        string projectId FK
        string initiativeId FK
        string parentId FK "EDA tree; root is virtual"
        string label
        string category
        string status "PLANNED/IN_PROGRESS/AT_RISK/DONE"
        string criticality "CRITICAL/HIGH/MODERATE/NON_CRITICAL"
        string ownerStakeholderId FK
        datetime targetDate
        datetime baselineDate
        bool isPinned
        string dataConfidence
    }
    PROJECT_BUDGET {
        string id PK
        string projectId FK "unique"
        float plannedAmount
        float actualAmount
        string unit "IDR_JUTA"
        string dataConfidence
    }
    ARCHITECTURE_RELATIONSHIP {
        string id PK
        string sourceNodeId FK
        string targetNodeId FK
        string type
        string dataConfidence
    }
    APPROVAL_REQUEST {
        string id PK
        string entityType
        string entityId
        string action
        string riskLevel
        json afterSnapshot
        string status
        string requestedByUserId FK
    }
    AUDIT_LOG {
        string id PK
        string actorUserId FK
        string action
        string entityType
        string entityId
        string sourceType
        string approvalRequestId FK
        datetime createdAt
    }
    REPORT {
        string id PK
        string type
        string scopeType
        string scopeId
        string status
        string generatedByUserId FK
    }
    INTEGRATION_CONFIGURATION {
        string id PK
        string key
        string status "NOT_CONNECTED default"
        datetime lastImportAt
        datetime lastExportAt
    }
    USER {
        string id PK
        string email
        string name
        string role
    }
```

> `INTEGRATION_CONFIGURATION` and `REPORT` are standalone configuration/output entities (no mandatory parent FK beyond the generating user), hence shown with attributes but without inbound relationship edges.

---

## 3. Referential Integrity Notes

- Deleting a `Project` is a HIGH-risk action and cascades only after explicit approval; children (tasks, milestones, RAID, decisions, nodes) are blocked from orphaning.
- `ArchitectureRelationship` requires both `sourceNodeId` and `targetNodeId` to exist (no dangling edges).
- `AuditLog` rows are never updated or deleted (append-only).
- `ApprovalRequest.afterSnapshot` holds the proposed change until applied; on APPLIED it links to the resulting `AuditLog`.
