import Link from "next/link";
import { Search, Bell, CheckCircle2, User } from "lucide-react";
import { prisma } from "@/lib/db";

export async function Topbar() {
  let pending = 0;
  try {
    pending = await prisma.approvalRequest.count({ where: { status: { in: ["PENDING", "CHANGES_REQUESTED"] } } });
  } catch {
    pending = 0;
  }
  return (
    <header className="flex h-14 shrink-0 items-center gap-4 border-b border-[var(--border)] bg-[var(--surface)] px-5">
      <div className="flex max-w-md flex-1 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-1.5">
        <Search className="h-4 w-4 text-muted" />
        <input
          type="text"
          placeholder="Search projects, tasks, initiatives…"
          className="w-full bg-transparent text-sm text-cloud-white placeholder:text-muted focus:outline-none"
          aria-label="Global search"
        />
      </div>

      <div className="ml-auto flex items-center gap-3">
        <Link
          href="/approvals"
          className="relative rounded-lg p-2 text-muted hover:bg-[var(--background)] hover:text-cloud-white"
          aria-label="Pending approvals"
          title="Pending approvals"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 font-mono text-[9px] text-lab-black">
            {pending}
          </span>
        </Link>
        <button
          className="rounded-lg p-2 text-muted hover:bg-[var(--background)] hover:text-cloud-white"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-2.5 py-1.5">
          <User className="h-4 w-4 text-muted" />
          <span className="text-sm text-cloud-white">IT Business Partner</span>
        </div>
      </div>
    </header>
  );
}
