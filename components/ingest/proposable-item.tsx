"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/workspace/fields";
import { runAction } from "@/components/workspace/runner";
import { proposeItemAction } from "@/app/actions/ingest";
import type { ItemType } from "@/lib/services/extraction";

export type CandidateDTO = {
  itemType: ItemType;
  fields: Record<string, string | undefined>;
  confidence: number;
  needsReview: boolean;
  pageNumber: number | null;
  rawSnippet: string;
  duplicate?: boolean;
};

function primaryKey(t: ItemType): "name" | "description" | "summary" | "title" {
  if (t === "milestone") return "name";
  if (t === "action") return "description";
  if (t === "status") return "summary";
  return "title";
}

const needsDate = (t: ItemType) => t === "milestone" || t === "task";

export function ProposableItem({
  candidate,
  projectId,
  sourceType,
  sourceRef,
}: {
  candidate: CandidateDTO;
  projectId: string | null;
  sourceType: "PDF" | "WHATSAPP";
  sourceRef?: string | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [proposed, setProposed] = useState(false);
  const pk = primaryKey(candidate.itemType);
  const [text, setText] = useState(candidate.fields[pk] ?? candidate.fields.title ?? "");
  const [date, setDate] = useState(candidate.fields.dueDate ?? "");

  function propose() {
    setError(null);
    if (!projectId) { setError("Select a target project first."); return; }
    start(async () => {
      const fields: Record<string, string | undefined> = { ...candidate.fields, [pk]: text };
      if (needsDate(candidate.itemType)) fields.dueDate = date || undefined;
      const err = await runAction(
        () => proposeItemAction({ itemType: candidate.itemType, projectId, fields, sourceType, sourceRef }),
        () => router.refresh(),
      );
      if (err) setError(err);
      else setProposed(true);
    });
  }

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        <span className="font-mono uppercase text-[var(--accent)]">{candidate.itemType}</span>
        <Badge variant={candidate.confidence >= 0.7 ? "positive" : "warning"}>
          {Math.round(candidate.confidence * 100)}% confidence
        </Badge>
        {candidate.needsReview && <Badge variant="warning">Needs review</Badge>}
        {candidate.duplicate && <Badge variant="muted">Possible duplicate</Badge>}
        {candidate.pageNumber != null && <span className="text-muted">p.{candidate.pageNumber}</span>}
        {candidate.fields.pic && <span className="text-muted">PIC: {candidate.fields.pic}</span>}
      </div>

      <p className="mb-2 text-xs italic text-muted">“{candidate.rawSnippet}”</p>

      <div className="flex flex-wrap items-center gap-2">
        <Input value={text} onChange={(e) => setText(e.target.value)} className="min-w-[220px] flex-1" disabled={proposed} />
        {needsDate(candidate.itemType) && (
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} disabled={proposed} />
        )}
        {proposed ? (
          <Badge variant="positive">Proposed → Approval Queue</Badge>
        ) : (
          <Button variant="outline" onClick={propose} disabled={pending || !text.trim()}>
            Propose
          </Button>
        )}
      </div>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
