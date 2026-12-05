"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Select, Th, Td, EmptyRow } from "@/components/workspace/fields";
import { runAction } from "@/components/workspace/runner";
import { RAID_TYPE, RAID_STATUS, SEVERITY } from "@/lib/validation/schemas";
import { createRaidAction, updateRaidAction, deleteRaidAction } from "@/app/actions/workspace";

export type RaidDTO = {
  id: string;
  type: string;
  title: string;
  severity: string | null;
  status: string;
  ownerName: string | null;
  projectCode: string;
};

export function RaidPanel({
  items,
  projectId,
  stakeholders,
}: {
  items: RaidDTO[];
  projectId?: string;
  stakeholders: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [type, setType] = useState("RISK");
  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState("");
  const [owner, setOwner] = useState("");

  const colSpan = projectId ? 5 : 6;

  function submit() {
    setError(null);
    if (!projectId) return;
    start(async () => {
      const err = await runAction(
        () => createRaidAction({ projectId, type, title, severity: severity || undefined, ownerStakeholderId: owner || null }),
        () => router.refresh(),
      );
      if (err) setError(err);
      else { setTitle(""); setSeverity(""); setOwner(""); }
    });
  }

  function changeStatus(id: string, next: string) {
    setError(null);
    start(async () => {
      const err = await runAction(() => updateRaidAction(id, { status: next }), () => router.refresh());
      if (err) setError(err);
    });
  }

  function remove(id: string) {
    setError(null);
    start(async () => {
      const err = await runAction((c) => deleteRaidAction(id, c), () => router.refresh());
      if (err) setError(err);
    });
  }

  return (
    <div className="space-y-3">
      {projectId && (
        <div className="flex flex-wrap items-end gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            {RAID_TYPE.map((t) => <option key={t} value={t}>{t}</option>)}
          </Select>
          <Input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} className="min-w-[200px] flex-1" />
          <Select value={severity} onChange={(e) => setSeverity(e.target.value)}>
            <option value="">Severity…</option>
            {SEVERITY.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Select value={owner} onChange={(e) => setOwner(e.target.value)}>
            <option value="">Owner…</option>
            {stakeholders.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
          <Button onClick={submit} disabled={pending || !title.trim()}>Add RAID</Button>
        </div>
      )}

      {error && <p className="text-sm text-danger">{error}</p>}

      <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-[var(--surface)]">
            <tr>
              {!projectId && <Th>Project</Th>}
              <Th>Type</Th>
              <Th>Title</Th>
              <Th>Severity</Th>
              <Th>Status</Th>
              <Th>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <EmptyRow colSpan={colSpan} label="No RAID items yet." />
            ) : (
              items.map((r) => (
                <tr key={r.id} className="border-t border-[var(--border)]">
                  {!projectId && <Td><span className="font-mono text-xs text-[var(--accent)]">{r.projectCode}</span></Td>}
                  <Td><span className="font-mono text-xs text-muted">{r.type}</span></Td>
                  <Td><span className="text-cloud-white">{r.title}</span>{r.ownerName && <span className="ml-2 text-xs text-muted">· {r.ownerName}</span>}</Td>
                  <Td><span className="text-muted">{r.severity ?? "—"}</span></Td>
                  <Td>
                    <Select value={r.status} onChange={(e) => changeStatus(r.id, e.target.value)} disabled={pending}>
                      {RAID_STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </Select>
                  </Td>
                  <Td>
                    <button onClick={() => remove(r.id)} disabled={pending} className="text-xs text-danger hover:underline">Delete</button>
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
