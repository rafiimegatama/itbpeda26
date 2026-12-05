import Link from "next/link";
import { prisma } from "@/lib/db";
import { listDocuments } from "@/lib/services/document";
import { PdfUpload } from "@/components/ingest/pdf-upload";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

function fmt(d: Date) {
  return new Date(d).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

export default async function DocumentsPage() {
  const [projects, docs] = await Promise.all([
    prisma.project.findMany({ orderBy: { code: "asc" }, select: { id: true, code: true, name: true } }),
    listDocuments(),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-cloud-white">Document Repository</h1>
      <p className="text-sm text-muted">
        Upload a PDF progress report. Text is extracted with page references; candidates are reviewed and
        proposed — nothing updates records until approved.
      </p>

      <PdfUpload projects={projects} />

      <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-[var(--surface)]">
            <tr className="text-left text-xs uppercase tracking-wider text-muted">
              <th className="px-3 py-2">File</th>
              <th className="px-3 py-2">Project</th>
              <th className="px-3 py-2">Pages</th>
              <th className="px-3 py-2">Items</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Uploaded</th>
            </tr>
          </thead>
          <tbody>
            {docs.length === 0 ? (
              <tr><td colSpan={6} className="px-3 py-6 text-center text-muted">No documents uploaded yet.</td></tr>
            ) : (
              docs.map((d) => (
                <tr key={d.id} className="border-t border-[var(--border)]">
                  <td className="px-3 py-2">
                    <Link href={`/documents/${d.id}/review`} className="text-cloud-white hover:text-[var(--accent)] hover:underline">
                      {d.fileName}
                    </Link>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-[var(--accent)]">{d.project?.code ?? "—"}</td>
                  <td className="px-3 py-2 text-muted">{d.pageCount ?? "—"}</td>
                  <td className="px-3 py-2 text-muted">{d._count.extracted}</td>
                  <td className="px-3 py-2">
                    <Badge variant={d.status === "FAILED" ? "danger" : "muted"}>{d.status}</Badge>
                  </td>
                  <td className="px-3 py-2 text-muted">{fmt(d.createdAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
