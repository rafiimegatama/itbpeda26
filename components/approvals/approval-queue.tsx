"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/workspace/fields";
import { runAction } from "@/components/workspace/runner";
import { approveAction, rejectAction } from "@/app/actions/approvals";

export type ApprovalDTO = {
  id: string;
  entityType: string;
  action: string;
  riskLevel: string;
  sourceType: string;
  sourceRef: string | null;
  requestedBy: string;
  createdAtISO: string;
  snapshot: Record<string, unknown>;
};

const riskVariant = (r: string) => (r === "HIGH" ? "danger" : r === "MEDIUM" ? "warning" : "muted");

function ApprovalRow({ a }: { a: ApprovalDTO }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const title = String(a.snapshot.title ?? a.snapshot.name ?? a.snapshot.description ?? a.snapshot.summary ?? "(no title)");
  const [edited, setEdited] = useState(title);
  const [date, setDate] = useState(String(a.snapshot.dueDate ?? ""));

  function approve() {
    setError(null);
    const payload: Record<string, unknown> = {};
    const key = a.snapshot.name !== undefined ? "name" : a.snapshot.description !== undefined ? "description" : a.snapshot.summary !== undefined ? "summary" : "title";
    if (edited !== title) payload[key] = edited;
    if (date) payload.dueDate = date;
    start(async () => {
      const err = await runAction((c) => approveAction(a.id, payload, c), () => router.refresh());
      if (err) setError(err);
    });
  }

  function reject() {
    setError(null);
    start(async () => {
      const err = await runAction(() => rejectAction(a.id), () => router.refresh());
      if (err) setError(err);
    });
  }

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        <span className="font-mono text-[var(--accent)]">{a.action} {a.entityType}</span>
        <Badge variant={riskVariant(a.riskLevel)}>{a.riskLevel}</Badge>
        <span className="text-muted">source: {a.sourceType}{a.sourceRef ? ` (${a.sourceRef})` : ""}</span>
        <span className="text-muted">· by {a.requestedBy}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Input value={edited} onChange={(e) => setEdited(e.target.value)} className="min-w-[240px] flex-1" />
        {(a.entityType === "Milestone" || a.entityType === "Task") && (
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        )}
        <Button onClick={approve} disabled={pending}>Approve &amp; apply</Button>
        <Button variant="outline" onClick={reject} disabled={pending}>Reject</Button>
      </div>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}

export function ApprovalQueue({ items }: { items: ApprovalDTO[] }) {
  if (items.length === 0) {
    return <p className="text-sm text-muted">No pending approvals.</p>;
  }
  return (
    <div className="space-y-3">
      {items.map((a) => <ApprovalRow key={a.id} a={a} />)}
    </div>
  );
}
