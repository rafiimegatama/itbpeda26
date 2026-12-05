"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea, Th, Td, EmptyRow } from "@/components/workspace/fields";
import { runAction } from "@/components/workspace/runner";
import { DECISION_STATUS } from "@/lib/validation/schemas";
import { createDecisionAction, updateDecisionAction, deleteDecisionAction } from "@/app/actions/workspace";

export type DecisionDTO = {
  id: string;
  title: string;
  status: string;
  outcome: string | null;
  actionCount: number;
  projectCode: string;
};

export function DecisionPanel({
  decisions,
  projectId,
}: {
  decisions: DecisionDTO[];
  projectId?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [outcome, setOutcome] = useState("");

  const colSpan = projectId ? 4 : 5;

  function submit() {
    setError(null);
    if (!projectId) return;
    start(async () => {
      const err = await runAction(
        () => createDecisionAction({ projectId, title, outcome: outcome || undefined }),
        () => router.refresh(),
      );
      if (err) setError(err);
      else { setTitle(""); setOutcome(""); }
    });
  }

  function changeStatus(id: string, next: string) {
    setError(null);
    start(async () => {
      const err = await runAction((c) => updateDecisionAction(id, { status: next }, c), () => router.refresh());
      if (err) setError(err);
    });
  }

  function remove(id: string) {
    setError(null);
    start(async () => {
      const err = await runAction((c) => deleteDecisionAction(id, c), () => router.refresh());
      if (err) setError(err);
    });
  }

  return (
    <div className="space-y-3">
      {projectId && (
        <div className="flex flex-wrap items-end gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
          <Input placeholder="Decision title" value={title} onChange={(e) => setTitle(e.target.value)} className="min-w-[200px] flex-1" />
          <Textarea placeholder="Outcome (optional)" value={outcome} onChange={(e) => setOutcome(e.target.value)} className="min-w-[220px] flex-1" />
          <Button onClick={submit} disabled={pending || !title.trim()}>Add decision</Button>
        </div>
      )}

      {error && <p className="text-sm text-danger">{error}</p>}

      <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-[var(--surface)]">
            <tr>
              {!projectId && <Th>Project</Th>}
              <Th>Decision</Th>
              <Th>Status</Th>
              <Th>Actions linked</Th>
              <Th>Manage</Th>
            </tr>
          </thead>
          <tbody>
            {decisions.length === 0 ? (
              <EmptyRow colSpan={colSpan} label="No decisions yet." />
            ) : (
              decisions.map((d) => (
                <tr key={d.id} className="border-t border-[var(--border)]">
                  {!projectId && <Td><span className="font-mono text-xs text-[var(--accent)]">{d.projectCode}</span></Td>}
                  <Td>
                    <span className="text-cloud-white">{d.title}</span>
                    {d.outcome && <span className="ml-2 text-xs text-muted">— {d.outcome}</span>}
                  </Td>
                  <Td>
                    <Select value={d.status} onChange={(e) => changeStatus(d.id, e.target.value)} disabled={pending}>
                      {DECISION_STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </Select>
                  </Td>
                  <Td><span className="font-mono text-muted">{d.actionCount}</span></Td>
                  <Td>
                    <button onClick={() => remove(d.id)} disabled={pending} className="text-xs text-danger hover:underline">Delete</button>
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
