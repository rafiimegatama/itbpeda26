"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { reportPdfAction } from "@/app/actions/architecture";

export function ReportExport() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function exportPdf() {
    setError(null);
    start(async () => {
      const res = await reportPdfAction();
      if (!res.ok) { setError(res.error); return; }
      const { base64, filename } = res.data!;
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url; a.download = filename; a.click();
      URL.revokeObjectURL(url);
    });
  }

  return (
    <div className="flex items-center gap-3">
      <Button onClick={exportPdf} disabled={pending}>{pending ? "Building PDF…" : "Export PDF"}</Button>
      {error && <span className="text-sm text-danger">{error}</span>}
    </div>
  );
}
