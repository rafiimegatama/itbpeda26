"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Select, Textarea } from "@/components/workspace/fields";
import { parseWhatsappAction } from "@/app/actions/ingest";
import { ProposableItem, type CandidateDTO } from "@/components/ingest/proposable-item";

export function WhatsappInbox({ projects }: { projects: { id: string; code: string; name: string }[] }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [projectId, setProjectId] = useState("");
  const [items, setItems] = useState<CandidateDTO[] | null>(null);
  const [sourceRef, setSourceRef] = useState<string | null>(null);
  const [meta, setMeta] = useState<{ messageCount: number } | null>(null);

  function parse() {
    setError(null);
    start(async () => {
      const res = await parseWhatsappAction(text, projectId || undefined);
      if (!res.ok) { setError(res.error); return; }
      setItems(res.data!.items as CandidateDTO[]);
      setSourceRef(res.data!.id);
      setMeta({ messageCount: res.data!.messageCount });
    });
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <span className="block text-xs text-muted">Target project (for proposing)</span>
            <Select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              <option value="">Select…</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
            </Select>
          </div>
        </div>
        <Textarea
          placeholder="Paste a WhatsApp conversation or progress update here…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="min-h-[160px] w-full"
        />
        <Button onClick={parse} disabled={pending || !text.trim()}>{pending ? "Parsing…" : "Parse"}</Button>
        {error && <p className="text-sm text-danger">{error}</p>}
      </div>

      {items && (
        <div className="space-y-3">
          <p className="text-sm text-muted">
            Parsed {meta?.messageCount ?? 0} message(s) → {items.length} candidate update(s).
            {items.length > 0 && " Review, edit, then Propose. Nothing is applied until approved."}
          </p>
          {items.length === 0 ? (
            <p className="text-sm text-muted">No structured updates detected in the text.</p>
          ) : (
            items.map((c, i) => (
              <ProposableItem key={i} candidate={c} projectId={projectId || null} sourceType="WHATSAPP" sourceRef={sourceRef} />
            ))
          )}
        </div>
      )}
    </div>
  );
}
