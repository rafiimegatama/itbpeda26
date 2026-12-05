"use server";

import { getCurrentUser } from "@/lib/auth/current-user";
import { runAction as run, type ActionResult } from "@/lib/server/action-result";
import * as taskSvc from "@/lib/services/task";
import * as milestoneSvc from "@/lib/services/milestone";
import * as raidSvc from "@/lib/services/raid";
import * as decisionSvc from "@/lib/services/decision";
import * as stakeholderSvc from "@/lib/services/stakeholder";
import { updateProjectHealth } from "@/lib/services/project";

async function actor() {
  return (await getCurrentUser()).id;
}

// --- Tasks ------------------------------------------------------------------
export async function createTaskAction(input: Record<string, unknown>): Promise<ActionResult> {
  return run(async () => taskSvc.createTask(await actor(), input as any));
}
export async function updateTaskAction(
  id: string,
  input: Record<string, unknown>,
  confirmed = false,
): Promise<ActionResult> {
  return run(async () => taskSvc.updateTask(await actor(), id, input as any, { confirmed }));
}
export async function deleteTaskAction(id: string, confirmed = false): Promise<ActionResult> {
  return run(async () => taskSvc.deleteTask(await actor(), id, { confirmed }));
}

// --- Milestones -------------------------------------------------------------
export async function createMilestoneAction(input: Record<string, unknown>): Promise<ActionResult> {
  return run(async () => milestoneSvc.createMilestone(await actor(), input as any));
}
export async function updateMilestoneAction(
  id: string,
  input: Record<string, unknown>,
  confirmed = false,
): Promise<ActionResult> {
  return run(async () => milestoneSvc.updateMilestone(await actor(), id, input as any, { confirmed }));
}
export async function deleteMilestoneAction(id: string, confirmed = false): Promise<ActionResult> {
  return run(async () => milestoneSvc.deleteMilestone(await actor(), id, { confirmed }));
}

// --- RAID -------------------------------------------------------------------
export async function createRaidAction(input: Record<string, unknown>): Promise<ActionResult> {
  return run(async () => raidSvc.createRaid(await actor(), input as any));
}
export async function updateRaidAction(id: string, input: Record<string, unknown>): Promise<ActionResult> {
  return run(async () => raidSvc.updateRaid(await actor(), id, input as any));
}
export async function deleteRaidAction(id: string, confirmed = false): Promise<ActionResult> {
  return run(async () => raidSvc.deleteRaid(await actor(), id, { confirmed }));
}

// --- Decisions --------------------------------------------------------------
export async function createDecisionAction(input: Record<string, unknown>): Promise<ActionResult> {
  return run(async () => decisionSvc.createDecision(await actor(), input as any));
}
export async function updateDecisionAction(
  id: string,
  input: Record<string, unknown>,
  confirmed = false,
): Promise<ActionResult> {
  return run(async () => decisionSvc.updateDecision(await actor(), id, input as any, { confirmed }));
}
export async function deleteDecisionAction(id: string, confirmed = false): Promise<ActionResult> {
  return run(async () => decisionSvc.deleteDecision(await actor(), id, { confirmed }));
}

// --- Stakeholders -----------------------------------------------------------
export async function createStakeholderAction(input: Record<string, unknown>): Promise<ActionResult> {
  return run(async () => stakeholderSvc.createStakeholder(await actor(), input as any));
}
export async function assignStakeholderAction(input: Record<string, unknown>): Promise<ActionResult> {
  return run(async () => stakeholderSvc.assignStakeholder(await actor(), input as any));
}
export async function setPrimaryPICAction(assignmentId: string, confirmed = false): Promise<ActionResult> {
  return run(async () => stakeholderSvc.setPrimaryPIC(await actor(), assignmentId, { confirmed }));
}
export async function removeAssignmentAction(assignmentId: string, confirmed = false): Promise<ActionResult> {
  return run(async () => stakeholderSvc.removeAssignment(await actor(), assignmentId, { confirmed }));
}

// --- Project health ---------------------------------------------------------
export async function updateHealthAction(
  code: string,
  input: Record<string, unknown>,
  confirmed = false,
): Promise<ActionResult> {
  return run(async () => updateProjectHealth(await actor(), code, input as any, { confirmed }));
}
