"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Select, Th, Td, EmptyRow } from "@/components/workspace/fields";
import { runAction } from "@/components/workspace/runner";
import { TASK_STATUS } from "@/lib/validation/schemas";
import { createTaskAction, updateTaskAction, deleteTaskAction } from "@/app/actions/workspace";

export type TaskDTO = {
  id: string;
  title: string;
  status: string;
  ownerName: string | null;
  dueDateISO: string | null;
  dependsOnTitle: string | null;
  projectCode: string;
};

const STATUS_VARIANT: Record<string, "default" | "positive" | "warning" | "danger" | "muted"> = {
  DONE: "positive",
  IN_PROGRESS: "default",
  BLOCKED: "danger",
  CANCELLED: "muted",
  TODO: "muted",
};

export function TaskPanel({
  tasks,
  projectId,
  stakeholders,
  taskOptions,
}: {
  tasks: TaskDTO[];
  projectId?: string;
  stakeholders: { id: string; name: string }[];
  taskOptions: { id: string; title: string }[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("TODO");
  const [owner, setOwner] = useState("");
  const [due, setDue] = useState("");
  const [dependsOn, setDependsOn] = useState("");

  const colSpan = projectId ? 5 : 6;

  function submit() {
    setError(null);
    if (!projectId) return;
    start(async () => {
      const err = await runAction(
        () =>
          createTaskAction({
            projectId,
            title,
            status,
            ownerStakeholderId: owner || null,
            dueDate: due || undefined,
            dependsOnTaskId: dependsOn || null,
          }),
        () => router.refresh(),
      );
      if (err) setError(err);
      else {
        setTitle("");
        setDue("");
        setOwner("");
        setDependsOn("");
      }
    });
  }

  function changeStatus(id: string, next: string) {
    setError(null);
    start(async () => {
      const err = await runAction((c) => updateTaskAction(id, { status: next }, c), () => router.refresh());
      if (err) setError(err);
    });
  }

  function remove(id: string) {
    setError(null);
    start(async () => {
      const err = await runAction((c) => deleteTaskAction(id, c), () => router.refresh());
      if (err) setError(err);
    });
  }

  return (
    <div className="space-y-3">
      {projectId && (
        <div className="flex flex-wrap items-end gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
          <Input placeholder="New task title" value={title} onChange={(e) => setTitle(e.target.value)} className="min-w-[200px] flex-1" />
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            {TASK_STATUS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
          <Select value={owner} onChange={(e) => setOwner(e.target.value)}>
            <option value="">Owner…</option>
            {stakeholders.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
          <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          <Select value={dependsOn} onChange={(e) => setDependsOn(e.target.value)}>
            <option value="">Depends on…</option>
            {taskOptions.map((t) => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </Select>
          <Button onClick={submit} disabled={pending || !title.trim()}>Add task</Button>
        </div>
      )}

      {error && <p className="text-sm text-danger">{error}</p>}

      <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-[var(--surface)]">
            <tr>
              {!projectId && <Th>Project</Th>}
              <Th>Task</Th>
              <Th>Status</Th>
              <Th>Owner</Th>
              <Th>Due</Th>
              <Th>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {tasks.length === 0 ? (
              <EmptyRow colSpan={colSpan} label="No tasks yet." />
            ) : (
              tasks.map((t) => (
                <tr key={t.id} className="border-t border-[var(--border)]">
                  {!projectId && <Td><span className="font-mono text-xs text-[var(--accent)]">{t.projectCode}</span></Td>}
                  <Td>
                    <span className="text-cloud-white">{t.title}</span>
                    {t.dependsOnTitle && <span className="ml-2 text-xs text-muted">↳ after {t.dependsOnTitle}</span>}
                  </Td>
                  <Td>
                    <Select value={t.status} onChange={(e) => changeStatus(t.id, e.target.value)} disabled={pending}>
                      {TASK_STATUS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </Select>
                  </Td>
                  <Td><span className="text-muted">{t.ownerName ?? "—"}</span></Td>
                  <Td><span className="text-muted">{t.dueDateISO ? t.dueDateISO.slice(0, 10) : "—"}</span></Td>
                  <Td>
                    <button onClick={() => remove(t.id)} disabled={pending} className="text-xs text-danger hover:underline">
                      Delete
                    </button>
                  </Td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {!projectId && <Badge variant="muted">Open a project workspace to add tasks</Badge>}
    </div>
  );
}
