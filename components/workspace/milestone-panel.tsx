"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Select, Th, Td, EmptyRow } from "@/components/workspace/fields";
import { runAction } from "@/components/workspace/runner";
import { MILESTONE_STATUS } from "@/lib/validation/schemas";
import { createMilestoneAction, updateMilestoneAction, deleteMilestoneAction } from "@/app/actions/workspace";

export type MilestoneDTO = {
  id: string;
  name: string;
  status: string;
  dueDateISO: string;
  projectCode: string;
};

export function MilestonePanel({
  milestones,
  projectId,
}: {
  milestones: MilestoneDTO[];
  projectId?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [due, setDue] = useState("");
  const [status, setStatus] = useState("PLANNED");

  const colSpan = projectId ? 4 : 5;

  function submit() {
    setError(null);
    if (!projectId) return;
    start(async () => {
      const err = await runAction(
        () => createMilestoneAction({ projectId, name, dueDate: due, status }),
        () => router.refresh(),
      );
      if (err) setError(err);
      else { setName(""); setDue(""); }
    });
  }

  function changeStatus(id: string, next: string) {
    setError(null);
    start(async () => {
      const err = await runAction((c) => updateMilestoneAction(id, { status: next }, c), () => router.refresh());
      if (err) setError(err);
    });
  }

  function remove(id: string) {
    setError(null);
    start(async () => {
      const err = await runAction((c) => deleteMilestoneAction(id, c), () => router.refresh());
      if (err) setError(err);
    });
  }

  return (
    <div className="space-y-3">
      {projectId && (
        <div className="flex flex-wrap items-end gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
          <Input placeholder="Milestone name" value={name} onChange={(e) => setName(e.target.value)} className="min-w-[200px] flex-1" />
          <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            {MILESTONE_STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Button onClick={submit} disabled={pending || !name.trim() || !due}>Add milestone</Button>
        </div>
      )}

      {error && <p className="text-sm text-danger">{error}</p>}

      <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-[var(--surface)]">
            <tr>
              {!projectId && <Th>Project</Th>}
              <Th>Milestone</Th>
              <Th>Due</Th>
              <Th>Status</Th>
              <Th>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {milestones.length === 0 ? (
              <EmptyRow colSpan={colSpan} label="No milestones yet." />
            ) : (
              milestones.map((m) => (
                <tr key={m.id} className="border-t border-[var(--border)]">
                  {!projectId && <Td><span className="font-mono text-xs text-[var(--accent)]">{m.projectCode}</span></Td>}
                  <Td><span className="text-cloud-white">{m.name}</span></Td>
                  <Td><span className="text-muted">{m.dueDateISO.slice(0, 10)}</span></Td>
                  <Td>
                    <Select value={m.status} onChange={(e) => changeStatus(m.id, e.target.value)} disabled={pending}>
                      {MILESTONE_STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </Select>
                  </Td>
                  <Td>
                    <button onClick={() => remove(m.id)} disabled={pending} className="text-xs text-danger hover:underline">Delete</button>
                  </Td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
