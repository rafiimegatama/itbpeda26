import { z } from "zod";
import { NODE_STATUS, CRITICALITY } from "@/lib/domain/architecture";

// --- Architecture Workspace (EDA Map) ---------------------------------------
export const NODE_CATEGORY = [
  "SYSTEM", "APPLICATION", "DATABASE", "API", "INTEGRATION", "INFRASTRUCTURE", "VENDOR", "DATAFLOW_TARGET", "OTHER",
] as const;
export const RELATIONSHIP_TYPE = ["DEPENDENCY", "ASSOCIATION", "DATA_FLOW", "INTEGRATION", "API_CALL", "HOSTS", "OTHER"] as const;
export const RELATIONSHIP_STATE = ["OK", "BLOCKED", "BROKEN"] as const;
export const LINE_STYLE = ["solid", "dashed", "dotted"] as const;
export const ARCH_RAID_TYPE = ["RISK", "ASSUMPTION", "ISSUE", "DEPENDENCY"] as const;

const isoDate = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD");

export const archNodeCreateSchema = z.object({
  projectId: z.string().min(1),
  parentId: z.string().optional().nullable(),
  label: z.string().trim().min(1, "Name is required").max(120),
  category: z.enum(NODE_CATEGORY).default("OTHER"),
  criticality: z.enum(CRITICALITY).optional().nullable(),
  status: z.enum(NODE_STATUS).optional().nullable(),
  ownerStakeholderId: z.string().optional().nullable(),
  targetDate: isoDate.optional().nullable(),
  progress: z.coerce.number().int().min(0).max(100).optional().nullable(),
  description: z.string().trim().max(2000).optional().nullable(),
  dataConfidence: z.enum(["CONFIRMED", "ASSUMPTION", "PLACEHOLDER"]).default("PLACEHOLDER"),
});

export const archNodeUpdateSchema = z.object({
  label: z.string().trim().min(1).max(120).optional(),
  category: z.enum(NODE_CATEGORY).optional(),
  criticality: z.enum(CRITICALITY).optional().nullable(),
  status: z.enum(NODE_STATUS).optional().nullable(),
  ownerStakeholderId: z.string().optional().nullable(),
  targetDate: isoDate.optional().nullable(),
  baselineDate: isoDate.optional().nullable(),
  progress: z.coerce.number().int().min(0).max(100).optional().nullable(),
  description: z.string().trim().max(2000).optional().nullable(),
  dataConfidence: z.enum(["CONFIRMED", "ASSUMPTION", "PLACEHOLDER"]).optional(),
});

export const archMoveSchema = z.object({
  positionX: z.number(),
  positionY: z.number(),
  isPinned: z.boolean().optional(),
});

export const archRelationshipSchema = z.object({
  sourceNodeId: z.string().min(1),
  targetNodeId: z.string().min(1),
  type: z.enum(RELATIONSHIP_TYPE).default("DEPENDENCY"),
  label: z.string().trim().max(120).optional().nullable(),
  lineStyle: z.enum(LINE_STYLE).optional().nullable(),
  state: z.enum(RELATIONSHIP_STATE).default("OK"),
});

export const archRelationshipUpdateSchema = z.object({
  type: z.enum(RELATIONSHIP_TYPE).optional(),
  label: z.string().trim().max(120).optional().nullable(),
  lineStyle: z.enum(LINE_STYLE).optional().nullable(),
  state: z.enum(RELATIONSHIP_STATE).optional(),
});

export const archRaidSchema = z.object({
  archNodeId: z.string().min(1),
  projectId: z.string().min(1),
  type: z.enum(ARCH_RAID_TYPE),
  title: z.string().trim().min(1).max(200),
  mitigation: z.string().trim().max(2000).optional().nullable(),
  dueDate: isoDate.optional().nullable(),
});

export const projectBudgetSchema = z.object({
  projectId: z.string().min(1),
  plannedAmount: z.coerce.number().min(0).optional().nullable(),
  actualAmount: z.coerce.number().min(0).optional().nullable(),
  dataConfidence: z.enum(["CONFIRMED", "ASSUMPTION", "PLACEHOLDER"]).default("PLACEHOLDER"),
});

/** Enum value sets (string enums for SQLite portability — see docs/DATA_MODEL.md). */
export const TASK_STATUS = ["TODO", "IN_PROGRESS", "BLOCKED", "DONE", "CANCELLED"] as const;
export const MILESTONE_STATUS = ["PLANNED", "IN_PROGRESS", "ACHIEVED", "MISSED", "AT_RISK"] as const;
export const RAID_TYPE = ["RISK", "ISSUE", "ASSUMPTION", "DEPENDENCY"] as const;
export const RAID_STATUS = ["OPEN", "MITIGATING", "CLOSED", "ACCEPTED"] as const;
export const SEVERITY = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;
export const DECISION_STATUS = ["PROPOSED", "APPROVED", "REJECTED", "SUPERSEDED"] as const;
export const ACTION_STATUS = ["OPEN", "IN_PROGRESS", "DONE", "CANCELLED"] as const;
export const HEALTH_STATUS = ["ON_TRACK", "AT_RISK", "OFF_TRACK", "NOT_STARTED", "ON_HOLD"] as const;

const optionalDate = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? new Date(v) : undefined));

export const taskCreateSchema = z.object({
  projectId: z.string().min(1),
  initiativeId: z.string().optional().nullable(),
  title: z.string().trim().min(1, "Title is required").max(200),
  status: z.enum(TASK_STATUS).default("TODO"),
  ownerStakeholderId: z.string().optional().nullable(),
  dueDate: optionalDate,
  dependsOnTaskId: z.string().optional().nullable(),
});

export const taskUpdateSchema = taskCreateSchema.partial().extend({
  progress: z.coerce.number().int().min(0).max(100).optional(),
});

export const milestoneCreateSchema = z.object({
  projectId: z.string().min(1),
  initiativeId: z.string().optional().nullable(),
  name: z.string().trim().min(1).max(200),
  dueDate: z.string().trim().min(1, "Due date is required").transform((v) => new Date(v)),
  status: z.enum(MILESTONE_STATUS).default("PLANNED"),
});

export const milestoneUpdateSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  dueDate: optionalDate,
  status: z.enum(MILESTONE_STATUS).optional(),
});

export const raidCreateSchema = z.object({
  projectId: z.string().min(1),
  type: z.enum(RAID_TYPE),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional(),
  severity: z.enum(SEVERITY).optional(),
  status: z.enum(RAID_STATUS).default("OPEN"),
  ownerStakeholderId: z.string().optional().nullable(),
});

export const raidUpdateSchema = raidCreateSchema.partial().omit({ projectId: true });

export const decisionCreateSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().trim().min(1).max(200),
  context: z.string().trim().max(4000).optional(),
  outcome: z.string().trim().max(4000).optional(),
  status: z.enum(DECISION_STATUS).default("PROPOSED"),
});

export const decisionUpdateSchema = decisionCreateSchema.partial().omit({ projectId: true });

export const stakeholderCreateSchema = z.object({
  name: z.string().trim().min(1).max(160),
  email: z.string().trim().email().optional().or(z.literal("")).transform((v) => v || undefined),
  role: z.string().trim().max(120).optional(),
  organization: z.string().trim().max(160).optional(),
});

export const assignmentCreateSchema = z.object({
  projectId: z.string().min(1),
  stakeholderId: z.string().min(1),
  assignmentRole: z.string().trim().min(1).max(120),
  isPrimaryPIC: z.coerce.boolean().default(false),
});

export const healthUpdateSchema = z.object({
  health: z.enum(HEALTH_STATUS),
  progress: z.coerce.number().int().min(0).max(100),
});
