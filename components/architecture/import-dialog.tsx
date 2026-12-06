"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/workspace/fields";
import { runAction } from "@/components/workspace/runner";
import { toCsv, CSV_COLUMNS } from "@/lib/domain/architecture-csv";
import { previewImportAction, applyImportAction } from "@/app/actions/architecture";

const TEMPLATE_ROWS: string[][] = [
  [...CSV_COLUMNS],
  ["Keamanan Data", "", "High", "Direncanakan", "2027-03-31", "IT Security", "Surrounding baru (contoh)", ""],
  ["Enkripsi", "Keamanan Data", "Critical", "Berjalan", "2027-01-29", "IT Security", "", ""],
  ["Audit Akses", "Keamanan Data", "Moderate", "Berisiko", "", "Internal Audit", "Log belum lengkap (contoh)", "Enkripsi"],
];

type Preview = { creates: number; updates: number; deletes: number; links: number; warnings: string[]; unresolvedPics: string[]; error?: string };

function download(filename: string, text: string) {
  const blob = new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export function ImportDialog({ projectCode, projectName, onClose }: { projectCode: string; projectName: string; onClose: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"merge" | "replace">("merge");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [createMissing, setCreateMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Debounced preview
  useEffect(() => {
    if (!text.trim()) { setPreview(null); return; }
    const t = setTimeout(() => {
      previewImportAction(projectCode, text, mode).then((res) => {
        if (res.ok) setPreview(res.data as Preview);
        else setPreview({ creates: 0, updates: 0, deletes: 0, links: 0, warnings: [], unresolvedPics: [], error: res.error });
      });
    }, 400);
    return () => clearTimeout(t);
  }, [text, mode, projectCode]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 300_000) { setError("File larger than 300 KB."); return; }
    const buf = await f.arrayBuffer();
    let decoded: string;
    try { decoded = new TextDecoder("utf-8", { fatal: true }).decode(buf); }
    catch { decoded = new TextDecoder("windows-1252").decode(buf); }
    setText(decoded);
  }

  function apply() {
    setError(null);
    if (!preview || preview.error) return;
    start(async () => {
      const err = await runAction(
        (confirmed) => applyImportAction(projectCode, text, mode, { confirmed, createMissingStakeholders: createMissing }),
        () => { router.refresh(); onClose(); },
      );
      if (err) setError(err);
    });
  }

  const canApply = Boolean(preview && !preview.error && (preview.creates || preview.updates || preview.deletes || preview.links || mode === "replace"));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 text-sm" onClick={(e) => e.stopPropagation()}>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-base font-semibold text-cloud-white">Import surrounding into {projectName}</h2>
          <button onClick={onClose} aria-label="Close" className="px-2 text-muted hover:text-cloud-white">✕</button>
        </div>
        <p className="mb-3 text-xs text-muted">
          Columns: <b>nama</b> (required), <b>induk</b> (empty = top-level), kekritisan, status, target (YYYY-MM-DD), pic, catatan,
          <b> dependensi</b> (items this row <i>influences</i>, separated by <code>|</code>). Delimiter auto-detected; max 300 rows.
        </p>

        <div className="mb-3 flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => download("template-surrounding.csv", toCsv(TEMPLATE_ROWS))}>Download template</Button>
          <Button variant="outline" size="sm" onClick={() => setText(toCsv(TEMPLATE_ROWS))}>Fill example</Button>
          <label className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs text-muted">
            Choose file
            <input type="file" accept=".csv,.txt,text/csv" onChange={onFile} className="hidden" />
          </label>
        </div>

        <Textarea placeholder="…or paste CSV here" value={text} onChange={(e) => setText(e.target.value)} className="min-h-[140px] w-full font-mono text-xs" />

        <div className="mt-3 flex gap-4 text-sm">
          <label className="flex items-center gap-1"><input type="radio" checked={mode === "merge"} onChange={() => setMode("merge")} /> Merge into this map</label>
          <label className="flex items-center gap-1"><input type="radio" checked={mode === "replace"} onChange={() => setMode("replace")} /> Replace this whole map</label>
        </div>

        {preview && (
          <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-xs" aria-live="polite">
            {preview.error ? (
              <p className="text-danger">{preview.error}</p>
            ) : (
              <>
                <p className="text-cloud-white">
                  <b>{preview.creates}</b> new · <b>{preview.updates}</b> updated · <b>{preview.links}</b> link(s)
                  {mode === "replace" && <> · <b className="text-danger">{preview.deletes}</b> existing removed</>}
                </p>
                {preview.unresolvedPics.length > 0 && (
                  <label className="mt-2 flex items-center gap-2 text-muted">
                    <input type="checkbox" checked={createMissing} onChange={(e) => setCreateMissing(e.target.checked)} />
                    Create {preview.unresolvedPics.length} missing stakeholder(s): {preview.unresolvedPics.join(", ")}
                  </label>
                )}
                {preview.warnings.map((w, i) => <div key={i} className="mt-1 text-amber">{w}</div>)}
              </>
            )}
          </div>
        )}

        {error && <p className="mt-2 text-sm text-danger">{error}</p>}

        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={apply} disabled={pending || !canApply}>{mode === "replace" ? "Replace (confirm)" : "Apply"}</Button>
        </div>
        <p className="mt-2 text-[11px] text-muted">Replace is HIGH-risk and asks for confirmation. Rows that change an already-assigned PIC also need confirmation.</p>
      </div>
    </div>
  );
}
