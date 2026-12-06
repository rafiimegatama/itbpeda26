import Link from "next/link";
import { Search, Bell, CheckCircle2, User, LogOut } from "lucide-react";
import { prisma } from "@/lib/db";
import { ThemeToggle } from "@/components/theme-toggle";
import { getCurrentUser } from "@/lib/auth/current-user";
import { logoutAction } from "@/app/actions/auth";

export async function Topbar() {
  let pending = 0;
  try {
    pending = await prisma.approvalRequest.count({ where: { status: { in: ["PENDING", "CHANGES_REQUESTED"] } } });
  } catch {
    pending = 0;
  }
  let userName = "Operator";
  try {
    userName = (await getCurrentUser()).name;
  } catch {
    userName = "Operator";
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
        <ThemeToggle />
        <button
          className="rounded-lg p-2 text-muted hover:bg-[var(--background)] hover:text-cloud-white"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-2.5 py-1.5">
          <User className="h-4 w-4 text-muted" />
          <span className="text-sm text-cloud-white">{userName}</span>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-lg p-2 text-muted hover:bg-[var(--background)] hover:text-cloud-white"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </form>
      </div>
    </header>
  );
}
