import { prisma } from "@/lib/db";
import { listProgressUpdates } from "@/lib/services/whatsapp";
import { WhatsappInbox } from "@/components/ingest/whatsapp-inbox";

export const dynamic = "force-dynamic";

function fmt(d: Date) {
  return new Date(d).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

export default async function InboxPage() {
  const [projects, updates] = await Promise.all([
    prisma.project.findMany({ orderBy: { code: "asc" }, select: { id: true, code: true, name: true } }),
    listProgressUpdates(10),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-cloud-white">WhatsApp Progress Inbox</h1>
      <p className="text-sm text-muted">
        Paste a WhatsApp conversation or progress update. It is parsed into structured candidates with
        confidence; you review and propose. No live WhatsApp API — nothing is applied until approved.
      </p>

      <WhatsappInbox projects={projects} />

      <div>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted">Recent pastes</h2>
        {updates.length === 0 ? (
          <p className="text-sm text-muted">No progress pastes yet.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {updates.map((u) => (
              <li key={u.id} className="flex items-center justify-between rounded border border-[var(--border)] px-3 py-2">
                <span className="truncate text-cloud-white">{u.rawText.slice(0, 80)}…</span>
                <span className="shrink-0 text-muted">{fmt(u.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
