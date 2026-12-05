import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/current-user";
import * as taskSvc from "@/lib/services/task";
import * as milestoneSvc from "@/lib/services/milestone";
import * as stakeholderSvc from "@/lib/services/stakeholder";
import { ConfirmationRequiredError } from "@/lib/services/governance";

let actorId: string;
let projectId: string;
const cleanup = {
  tasks: [] as string[],
  milestones: [] as string[],
  stakeholders: [] as string[],
  assignments: [] as string[],
};

beforeAll(async () => {
  actorId = (await getCurrentUser()).id;
  const mdm = await prisma.project.findUniqueOrThrow({ where: { code: "MDM" } });
  projectId = mdm.id;
});

afterAll(async () => {
  await prisma.task.deleteMany({ where: { id: { in: cleanup.tasks } } });
  await prisma.milestone.deleteMany({ where: { id: { in: cleanup.milestones } } });
  await prisma.projectAssignment.deleteMany({ where: { id: { in: cleanup.assignments } } });
  await prisma.stakeholder.deleteMany({ where: { id: { in: cleanup.stakeholders } } });
  await prisma.$disconnect();
});

describe("Phase 2 — CRUD + governance + audit", () => {
  it("creates a task and writes an audit entry", async () => {
    const t = await taskSvc.createTask(actorId, { projectId, title: "Integration task" });
    cleanup.tasks.push(t.id);
    expect(t.status).toBe("TODO");
    const audits = await prisma.auditLog.count({ where: { entityType: "Task", entityId: t.id, action: "CREATE" } });
    expect(audits).toBe(1);
  });

  it("updates task status and audits before/after", async () => {
    const t = await taskSvc.createTask(actorId, { projectId, title: "Status task" });
    cleanup.tasks.push(t.id);
    await taskSvc.updateTask(actorId, t.id, { status: "IN_PROGRESS" });
    const updated = await prisma.task.findUniqueOrThrow({ where: { id: t.id } });
    expect(updated.status).toBe("IN_PROGRESS");
    const audit = await prisma.auditLog.findFirst({
      where: { entityType: "Task", entityId: t.id, action: "UPDATE" },
      orderBy: { createdAt: "desc" },
    });
    expect(audit?.afterSnapshot).toContain("IN_PROGRESS");
  });

  it("requires explicit confirmation to delete a referenced task (HIGH risk)", async () => {
    const a = await taskSvc.createTask(actorId, { projectId, title: "Predecessor" });
    const b = await taskSvc.createTask(actorId, { projectId, title: "Dependent", dependsOnTaskId: a.id });
    cleanup.tasks.push(a.id, b.id);

    await expect(taskSvc.deleteTask(actorId, a.id)).rejects.toBeInstanceOf(ConfirmationRequiredError);

    // With confirmation it proceeds (optional dependency is set null, B survives).
    await taskSvc.deleteTask(actorId, a.id, { confirmed: true });
    const aGone = await prisma.task.findUnique({ where: { id: a.id } });
    const bStill = await prisma.task.findUnique({ where: { id: b.id } });
    expect(aGone).toBeNull();
    expect(bStill).not.toBeNull();
  });

  it("requires confirmation to change an approved-baseline milestone", async () => {
    const m = await prisma.milestone.create({
      data: { projectId, name: "Baseline MS", dueDate: new Date(), status: "PLANNED", isApprovedBaseline: true },
    });
    cleanup.milestones.push(m.id);
    await expect(milestoneSvc.updateMilestone(actorId, m.id, { status: "ACHIEVED" })).rejects.toBeInstanceOf(
      ConfirmationRequiredError,
    );
    const ok = await milestoneSvc.updateMilestone(actorId, m.id, { status: "ACHIEVED" }, { confirmed: true });
    expect(ok.status).toBe("ACHIEVED");
  });

  it("requires confirmation to change the primary PIC (HIGH risk)", async () => {
    const s = await stakeholderSvc.createStakeholder(actorId, { name: "Test PIC", email: "" });
    cleanup.stakeholders.push(s.id);
    const a = await stakeholderSvc.assignStakeholder(actorId, {
      projectId,
      stakeholderId: s.id,
      assignmentRole: "Sponsor",
      isPrimaryPIC: false,
    });
    cleanup.assignments.push(a.id);
    await expect(stakeholderSvc.setPrimaryPIC(actorId, a.id)).rejects.toBeInstanceOf(ConfirmationRequiredError);
    const promoted = await stakeholderSvc.setPrimaryPIC(actorId, a.id, { confirmed: true });
    expect(promoted.isPrimaryPIC).toBe(true);
  });
});
