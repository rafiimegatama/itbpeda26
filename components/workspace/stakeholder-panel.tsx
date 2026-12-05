"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Select, Th, Td, EmptyRow } from "@/components/workspace/fields";
import { runAction } from "@/components/workspace/runner";
import {
  createStakeholderAction,
  assignStakeholderAction,
  setPrimaryPICAction,
  removeAssignmentAction,
} from "@/app/actions/workspace";

export type AssignmentDTO = {
  id: string;
  name: string;
  email: string | null;
  assignmentRole: string;
  isPrimaryPIC: boolean;
};

export function StakeholderPanel({
  projectId,
  assignments,
  allStakeholders,
}: {
  projectId: string;
  assignments: AssignmentDTO[];
  allStakeholders: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // new stakeholder
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [sRole, setSRole] = useState("");

  // assignment
  const [selStakeholder, setSelStakeholder] = useState("");
  const [aRole, setARole] = useState("");

  function addStakeholder() {
    setError(null);
    start(async () => {
      const err = await runAction(
        () => createStakeholderAction({ name, email: email || "", role: sRole || undefined }),
        () => router.refresh(),
      );
      if (err) setError(err);
      else { setName(""); setEmail(""); setSRole(""); }
    });
  }

  function assign() {
    setError(null);
    start(async () => {
      const err = await runAction(
        () => assignStakeholderAction({ projectId, stakeholderId: selStakeholder, assignmentRole: aRole }),
        () => router.refresh(),
      );
      if (err) setError(err);
      else { setSelStakeholder(""); setARole(""); }
    });
  }

  function makePIC(id: string) {
    setError(null);
    start(async () => {
      const err = await runAction((c) => setPrimaryPICAction(id, c), () => router.refresh());
      if (err) setError(err);
    });
  }

  function remove(id: string) {
    setError(null);
    start(async () => {
      const err = await runAction((c) => removeAssignmentAction(id, c), () => router.refresh());
      if (err) setError(err);
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">New stakeholder</p>
          <Input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} className="w-full" />
          <Input placeholder="Email (optional)" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full" />
          <Input placeholder="Role (optional)" value={sRole} onChange={(e) => setSRole(e.target.value)} className="w-full" />
          <Button onClick={addStakeholder} disabled={pending || !name.trim()}>Create stakeholder</Button>
        </div>

        <div className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">Assign to this project</p>
          <Select value={selStakeholder} onChange={(e) => setSelStakeholder(e.target.value)} className="w-full">
            <option value="">Select stakeholder…</option>
            {allStakeholders.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
          <Input placeholder="Assignment role (e.g. Sponsor)" value={aRole} onChange={(e) => setARole(e.target.value)} className="w-full" />
          <Button onClick={assign} disabled={pending || !selStakeholder || !aRole.trim()}>Assign</Button>
        </div>
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}

      <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-[var(--surface)]">
            <tr>
              <Th>Stakeholder</Th>
              <Th>Assignment role</Th>
              <Th>PIC</Th>
              <Th>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {assignments.length === 0 ? (
              <EmptyRow colSpan={4} label="No stakeholders assigned yet." />
            ) : (
              assignments.map((a) => (
                <tr key={a.id} className="border-t border-[var(--border)]">
                  <Td>
                    <span className="text-cloud-white">{a.name}</span>
                    {a.email && <span className="ml-2 text-xs text-muted">{a.email}</span>}
                  </Td>
                  <Td><span className="text-muted">{a.assignmentRole}</span></Td>
                  <Td>{a.isPrimaryPIC ? <Badge variant="positive">Primary PIC</Badge> : <span className="text-muted">—</span>}</Td>
                  <Td>
                    <div className="flex gap-3">
                      {!a.isPrimaryPIC && (
                        <button onClick={() => makePIC(a.id)} disabled={pending} className="text-xs text-[var(--accent)] hover:underline">
                          Make PIC
                        </button>
                      )}
                      <button onClick={() => remove(a.id)} disabled={pending} className="text-xs text-danger hover:underline">Remove</button>
                    </div>
                  </Td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted">Changing the primary PIC is a HIGH-risk action and requires confirmation.</p>
    </div>
  );
}
