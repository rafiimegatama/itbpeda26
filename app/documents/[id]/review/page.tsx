import Link from "next/link";
import { notFound } from "next/navigation";
import { getDocumentWithItems, parseItemPayload } from "@/lib/services/document";
import { ProposableItem, type CandidateDTO } from "@/components/ingest/proposable-item";
import { Badge } from "@/components/ui/badge";
import type { ItemType } from "@/lib/services/extraction";

export const dynamic = "force-dynamic";

export default async function ReviewPage({ params }: { params: { id: string } }) {
  const doc = await getDocumentWithItems(params.id);
  if (!doc) notFound();

  const candidates: (CandidateDTO & { id: string })[] = doc.extracted.map((e) => {
    const payload = parseItemPayload(e.parsedPayload) as Record<string, string | undefined> & {
      confidence?: number;
      duplicate?: boolean;
    };
    const { confidence, duplicate, ...fields } = payload;
    return {
      id: e.id,
      itemType: e.itemType as ItemType,
      fields,
      confidence: e.confidence ?? confidence ?? 0,
      needsReview: e.needsReview,
      pageNumber: e.pageNumber,
      rawSnippet: e.rawSnippet,
      duplicate: Boolean(duplicate),
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold text-cloud-white">Extraction Review</h1>
        <Badge variant={doc.status === "FAILED" ? "danger" : "muted"}>{doc.status}</Badge>
      </div>
      <div className="flex flex-wrap items-center gap-4 text-sm text-muted">
        <span>File: <span className="text-cloud-white">{doc.fileName}</span></span>
        <span>Project: <span className="font-mono text-[var(--accent)]">{doc.project?.code ?? "—"}</span></span>
        <span>Pages: {doc.pageCount ?? "—"}</span>
        {doc.reportingPeriod && <span>Period: {doc.reportingPeriod}</span>}
        <Link href="/documents" className="text-[var(--accent)] hover:underline">← All documents</Link>
      </div>

      {doc.status === "FAILED" ? (
        <p className="text-sm text-danger">Text extraction failed for this file. Try a text-based (non-scanned) PDF.</p>
      ) : candidates.length === 0 ? (
        <p className="text-sm text-muted">No candidate items were detected in this document.</p>
      ) : (
        <>
          <p className="text-sm text-muted">
            {candidates.length} candidate(s). Each shows its source page and confidence. Edit if needed, then
            Propose to send to the Approval Queue. Nothing updates project records until approved.
          </p>
          <div className="space-y-3">
            {candidates.map((c) => (
              <ProposableItem
                key={c.id}
                candidate={c}
                projectId={doc.projectId}
                sourceType="PDF"
                sourceRef={`${doc.fileName}${c.pageNumber != null ? ` p.${c.pageNumber}` : ""}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
