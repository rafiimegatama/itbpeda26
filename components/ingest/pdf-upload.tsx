"use client";

import { useState, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/workspace/fields";
import { uploadPdfAction } from "@/app/actions/ingest";

export function PdfUpload({ projects }: { projects: { id: string; code: string; name: string }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [projectId, setProjectId] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function upload() {
    setError(null);
    const file = fileRef.current?.files?.[0];
    if (!file) { setError("Choose a PDF file."); return; }
    if (!projectId) { setError("Select a target project."); return; }
    const fd = new FormData();
    fd.set("pdf", file);
    fd.set("projectId", projectId);
    start(async () => {
      const res = await uploadPdfAction(fd);
      if (!res.ok) { setError(res.error); return; }
      router.push(`/documents/${res.data!.documentId}/review`);
    });
  }

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="space-y-1">
        <span className="block text-xs text-muted">Target project</span>
        <Select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
          <option value="">Select…</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
        </Select>
      </div>
      <div className="space-y-1">
        <span className="block text-xs text-muted">PDF file</span>
        <input ref={fileRef} type="file" accept="application/pdf,.pdf" className="text-sm text-cloud-white file:mr-3 file:rounded file:border-0 file:bg-[var(--accent)] file:px-3 file:py-1.5 file:text-lab-black" />
      </div>
      <Button onClick={upload} disabled={pending}>{pending ? "Extracting…" : "Upload & extract"}</Button>
      {error && <p className="w-full text-sm text-danger">{error}</p>}
    </div>
  );
}
