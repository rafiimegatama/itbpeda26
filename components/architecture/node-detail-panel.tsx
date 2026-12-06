"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Select, Textarea } from "@/components/workspace/fields";
import { runAction } from "@/components/workspace/runner";
import { ConfidenceBadge } from "@/components/status";
import { CRITICALITY, NODE_STATUS, CRIT_LABEL, STATUS_LABEL, subtreeIds } from "@/lib/domain/architecture";
import { ARCH_RAID_TYPE } from "@/lib/validation/schemas";
import type { ActionResult } from "@/lib/server/action-result";
import {
  createNodeAction, updateNodeAction, deleteNodeAction, reparentNodeAction,
  addRelationshipAction, updateRelationshipAction, removeRelationshipAction, addRaidAction, toggleRaidAction,
} from "@/app/actions/architecture";

export type ScopeNode = {
  id: string; parentId: string | null; label: string; category: string;
  status: string | null; criticality: string | null; ownerStakeholderId: string | null; ownerName: string | null;
  targetDate: string | null; baselineDate: string | null; progress: number | null; description: string | null; dataConfidence: string;
  positionX: number; positionY: number; isPinned: boolean;
  updatedAt: string;
};
export type ScopeRel = { id: string; sourceNodeId: string; targetNodeId: string; type: string; label: string | null; state: string; lineStyle: string | null };
export type ScopeRaid = { id: string; archNodeId: string | null; type: string; title: string; mitigation: string | null; status: string; dueDate: string | null };

export function NodeDetailPanel({
  node, nodes, relationships, raid, stakeholders, projectId, onClose,
  onImpact, impactActive, impactCount, impactOutScope, onClearImpact,
}: {
  node: ScopeNode;
  nodes: ScopeNode[];
  relationships: ScopeRel[];
  raid: ScopeRaid[];
  stakeholders: { id: string; name: string }[];
  projectId: string;
  onClose: () => void;
  onImpact?: () => void;
  impactActive?: boolean;
  impactCount?: number;
  impactOutScope?: { label: string; projectCode: string }[];
  onClearImpact?: () => void;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [childName, setChildName] = useState("");
  const [depTarget, setDepTarget] = useState("");
  const [depType, setDepType] = useState("DEPENDENCY");
  const [raidType, setRaidType] = useState("RISK");
  const [raidTitle, setRaidTitle] = useState("");
  const [raidMit, setRaidMit] = useState("");

  const run = (call: (c: boolean) => Promise<ActionResult<unknown>>) =>
    start(async () => {
      setError(null);
      const err = await runAction(call, () => router.refresh());
      if (err) setError(err);
    });

  const upd = (patch: Record<string, unknown>) =>
    run((c) => updateNodeAction(node.id, patch, { reason, confirmed: c, expectedUpdatedAt: node.updatedAt }));

  const descendants = new Set(subtreeIds(node.id, nodes.map((n) => ({ id: n.id, parentId: n.parentId }))));
  const parentOptions = nodes.filter((n) => !descendants.has(n.id));
  const nodeRaid = raid.filter((r) => r.archNodeId === node.id);
  const deps = relationships.filter((r) => r.sourceNodeId === node.id || r.targetNodeId === node.id);
  const depTargetOptions = nodes.filter((n) => n.id !== node.id && !deps.some((d) => d.sourceNodeId === n.id || d.targetNodeId === n.id));

  const addChild = () => {
    const name = childName.trim();
    if (!name) return;
    run(() => createNodeAction({ projectId, parentId: node.id, label: name }));
    setChildName("");
  };
  const addDep = () => {
    if (!depTarget) return;
    run(() => addRelationshipAction({ sourceNodeId: node.id, targetNodeId: depTarget, type: depType }));
    setDepTarget("");
  };
  const addRaidItem = () => {
    if (!raidTitle.trim()) return;
    run(() => addRaidAction({ archNodeId: node.id, projectId, type: raidType, title: raidTitle, mitigation: raidMit || undefined }));
    setRaidTitle(""); setRaidMit("");
  };

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto p-4 text-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-cloud-white">{node.label}</h2>
          <ConfidenceBadge confidence={node.dataConfidence} />
        </div>
        <button onClick={onClose} aria-label="Close detail" className="rounded px-2 text-muted hover:text-cloud-white">✕</button>
      </div>

      {error && <p className="rounded bg-danger/10 px-2 py-1 text-danger">{error}</p>}

      <div className="flex items-end gap-2">
        <Input placeholder="New child name" value={childName} onChange={(e) => setChildName(e.target.value)} className="flex-1" />
        <Button onClick={addChild} disabled={pending || !childName.trim()}>Add child</Button>
      </div>

      <label className="space-y-1"><span className="text-xs text-muted">Parent (reparent)</span>
        <Select value={node.parentId ?? ""} onChange={(e) => run(() => reparentNodeAction(node.id, e.target.value || null, { expectedUpdatedAt: node.updatedAt }))} className="w-full">
          <option value="">(top level)</option>
          {parentOptions.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
        </Select>
      </label>

      <label className="space-y-1"><span className="text-xs text-muted">Name</span>
        <Input defaultValue={node.label} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== node.label) upd({ label: v }); }} className="w-full" />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1"><span className="text-xs text-muted">Criticality</span>
          <Select value={node.criticality ?? ""} onChange={(e) => upd({ criticality: e.target.value || null })} className="w-full">
            <option value="">Not set</option>
            {CRITICALITY.map((c) => <option key={c} value={c}>{CRIT_LABEL[c]}</option>)}
          </Select>
        </label>
        <label className="space-y-1"><span className="text-xs text-muted">Status</span>
          <Select value={node.status ?? ""} onChange={(e) => upd({ status: e.target.value || null })} className="w-full">
            <option value="">Not set</option>
            {NODE_STATUS.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </Select>
        </label>
      </div>

      <label className="space-y-1"><span className="text-xs text-muted">PIC</span>
        <Select value={node.ownerStakeholderId ?? ""} onChange={(e) => upd({ ownerStakeholderId: e.target.value || null })} className="w-full">
          <option value="">Belum diisi</option>
          {stakeholders.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1"><span className="text-xs text-muted">Target</span>
          <Input type="date" defaultValue={node.targetDate?.slice(0, 10) ?? ""} onBlur={(e) => { if ((e.target.value || null) !== (node.targetDate?.slice(0, 10) ?? null)) upd({ targetDate: e.target.value || null }); }} className="w-full" />
        </label>
        <div className="space-y-1"><span className="text-xs text-muted">Baseline</span>
          <p className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-1.5 text-muted">{node.baselineDate?.slice(0, 10) ?? "—"}</p>
        </div>
      </div>

      <label className="space-y-1"><span className="text-xs text-muted">Progress (%)</span>
        <Input type="number" min={0} max={100} defaultValue={node.progress ?? ""} onBlur={(e) => {
          const v = e.target.value === "" ? null : Math.max(0, Math.min(100, Number(e.target.value)));
          if (v !== (node.progress ?? null)) upd({ progress: v });
        }} className="w-full" />
      </label>

      <label className="space-y-1"><span className="text-xs text-muted">Notes</span>
        <Textarea defaultValue={node.description ?? ""} onBlur={(e) => { if ((e.target.value || null) !== (node.description ?? null)) upd({ description: e.target.value || null }); }} className="w-full" />
      </label>

      <label className="space-y-1"><span className="text-xs text-muted">Reason (required to change a set criticality / target / PIC)</span>
        <Input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} className="w-full" />
      </label>

      {onImpact && (
        <div className="border-t border-[var(--border)] pt-2">
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onImpact}>Analyze impact</Button>
            {impactActive && <button onClick={onClearImpact} className="text-xs text-[var(--accent)] hover:underline">Clear highlight</button>}
          </div>
          {impactActive && (
            <p className="mt-1 text-xs text-muted">
              {impactCount ?? 0} downstream item(s) highlighted.
              {impactOutScope && impactOutScope.length > 0 && (
                <> In other projects: {impactOutScope.map((o) => `${o.label} (${o.projectCode})`).join(", ")}.</>
              )}
            </p>
          )}
        </div>
      )}

      <div className="border-t border-[var(--border)] pt-2">
        <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted">Links (→ influences)</p>
        {deps.length === 0 ? <p className="text-xs text-muted">None.</p> : deps.map((d) => {
          const otherId = d.sourceNodeId === node.id ? d.targetNodeId : d.sourceNodeId;
          const other = nodes.find((n) => n.id === otherId);
          const dir = d.sourceNodeId === node.id ? "→" : "←";
          const blocked = d.state === "BLOCKED" || d.state === "BROKEN";
          return (
            <div key={d.id} className="flex items-center justify-between gap-2 py-0.5">
              <span className="truncate text-cloud-white">
                {dir} {other?.label ?? "(other project)"}
                <span className="ml-1 font-mono text-[10px] text-muted">{d.type === "ASSOCIATION" ? "assoc" : "dep"}{blocked ? " · blocked" : ""}</span>
              </span>
              <span className="flex shrink-0 gap-1">
                <button onClick={() => run(() => updateRelationshipAction(d.id, { state: blocked ? "OK" : "BLOCKED" }))} className="text-xs text-[var(--accent)] hover:underline">{blocked ? "Unblock" : "Block"}</button>
                <button onClick={() => run(() => removeRelationshipAction(d.id))} className="text-xs text-danger hover:underline">Unlink</button>
              </span>
            </div>
          );
        })}
        <div className="mt-1 flex items-center gap-1">
          <Select value={depType} onChange={(e) => setDepType(e.target.value)} className="w-24" aria-label="Link type">
            <option value="DEPENDENCY">Dependency</option>
            <option value="ASSOCIATION">Association</option>
          </Select>
          <Select value={depTarget} onChange={(e) => setDepTarget(e.target.value)} className="flex-1">
            <option value="">Link to…</option>
            {depTargetOptions.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
          </Select>
          <Button variant="outline" disabled={!depTarget || pending} onClick={addDep}>Link</Button>
        </div>
      </div>

      <div className="border-t border-[var(--border)] pt-2">
        <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted">RAID ({nodeRaid.filter((r) => r.status !== "CLOSED" && r.status !== "ACCEPTED").length} open)</p>
        {nodeRaid.map((r) => (
          <div key={r.id} className="flex items-center justify-between py-0.5">
            <span className="text-cloud-white"><span className="font-mono text-xs text-[var(--accent)]">{r.type}</span> {r.title}{r.status === "CLOSED" || r.status === "ACCEPTED" ? " (closed)" : ""}</span>
            <button onClick={() => run(() => toggleRaidAction(r.id))} className="text-xs text-[var(--accent)] hover:underline">{r.status === "CLOSED" || r.status === "ACCEPTED" ? "Reopen" : "Close"}</button>
          </div>
        ))}
        <div className="mt-1 space-y-1">
          <div className="flex gap-2">
            <Select value={raidType} onChange={(e) => setRaidType(e.target.value)}>{ARCH_RAID_TYPE.map((t) => <option key={t} value={t}>{t}</option>)}</Select>
            <Input placeholder="Title" value={raidTitle} onChange={(e) => setRaidTitle(e.target.value)} className="flex-1" />
          </div>
          <Input placeholder="Mitigation (optional)" value={raidMit} onChange={(e) => setRaidMit(e.target.value)} className="w-full" />
          <Button variant="outline" disabled={!raidTitle.trim() || pending} onClick={addRaidItem}>Add RAID</Button>
        </div>
      </div>

      <div className="mt-auto flex gap-2 border-t border-[var(--border)] pt-3">
        <button onClick={() => run((c) => deleteNodeAction(node.id, c))} disabled={pending} className="text-sm text-danger hover:underline">
          Delete node (+ subtree)
        </button>
      </div>
      <Badge variant="muted">Changing a set PIC or the baseline is HIGH-risk (needs confirmation).</Badge>
    </div>
  );
}
