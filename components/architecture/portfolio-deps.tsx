"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/workspace/fields";
import { runAction } from "@/components/workspace/runner";
import { addRelationshipAction, removeRelationshipAction } from "@/app/actions/architecture";

type Link = { id: string; source: { label: string; projectCode: string }; target: { label: string; projectCode: string } };
type GlobalNode = { id: string; label: string; projectCode: string };

export function PortfolioDeps({ links, index }: { links: Link[]; index: GlobalNode[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const byProject = index.reduce<Record<string, GlobalNode[]>>((acc, n) => { (acc[n.projectCode] ??= []).push(n); return acc; }, {});
  const codes = Object.keys(byProject).sort();

  const run = (call: (c: boolean) => ReturnType<typeof addRelationshipAction>, done?: () => void) =>
    start(async () => { setError(null); const err = await runAction(call, () => { router.refresh(); done?.(); }); if (err) setError(err); });

  function addLink() {
    if (!from || !to || from === to) { setError("Pick two different nodes."); return; }
    const fp = index.find((n) => n.id === from)?.projectCode;
    const tp = index.find((n) => n.id === to)?.projectCode;
    if (fp === tp) { setError("Cross-project dependencies must span two different projects."); return; }
    run(() => addRelationshipAction({ sourceNodeId: from, targetNodeId: to, type: "DEPENDENCY" }), () => { setFrom(""); setTo(""); });
  }

  const picker = (value: string, onChange: (v: string) => void, label: string) => (
    <Select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className="min-w-[200px] flex-1">
      <option value="">{label}</option>
      {codes.map((code) => (
        <optgroup key={code} label={code}>
          {byProject[code].map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
        </optgroup>
      ))}
    </Select>
  );

  return (
    <div className="space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">Cross-project dependencies</h2>
      {links.length === 0 ? (
        <p className="text-sm text-muted">None yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-[var(--surface)] text-xs uppercase tracking-wider text-muted">
              <tr><th className="px-3 py-2 text-left">Source (influences)</th><th className="px-3 py-2 text-left">Target</th><th className="px-3 py-2"></th></tr>
            </thead>
            <tbody>
              {links.map((l) => (
                <tr key={l.id} className="border-t border-[var(--border)]">
                  <td className="px-3 py-2 text-cloud-white">{l.source.label} <span className="font-mono text-xs text-[var(--accent)]">{l.source.projectCode}</span></td>
                  <td className="px-3 py-2 text-cloud-white">{l.target.label} <span className="font-mono text-xs text-[var(--accent)]">{l.target.projectCode}</span></td>
                  <td className="px-3 py-2 text-right"><button onClick={() => run(() => removeRelationshipAction(l.id))} disabled={pending} className="text-xs text-danger hover:underline">Unlink</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {picker(from, setFrom, "Source node")}
        <span className="text-muted">→</span>
        {picker(to, setTo, "Target node")}
        <Button onClick={addLink} disabled={pending || !from || !to}>Link</Button>
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}
