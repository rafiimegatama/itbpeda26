"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS, PROJECTS } from "@/lib/nav";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] md:flex">
      <div className="flex h-14 items-center gap-2 border-b border-[var(--border)] px-5">
        <div className="h-6 w-6 rounded-md bg-[var(--accent)]" aria-hidden />
        <span className="text-sm font-semibold tracking-tight text-cloud-white">
          IT BP Workspace
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                    active
                      ? "bg-[var(--accent)]/15 text-[var(--accent)]"
                      : "text-muted hover:bg-[var(--background)] hover:text-cloud-white",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  {item.phase > 1 && (
                    <span className="rounded bg-[var(--background)] px-1.5 py-0.5 font-mono text-[10px] text-muted">
                      P{item.phase}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-6 px-3">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted">
            Projects
          </p>
          <ul className="space-y-1">
            {PROJECTS.map((p) => (
              <li key={p.code}>
                <Link
                  href={`/projects`}
                  className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm text-muted hover:bg-[var(--background)] hover:text-cloud-white"
                  title={p.name}
                >
                  <span className="font-mono text-[11px] text-[var(--accent)]">{p.code}</span>
                  <span className="truncate">{p.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <div className="border-t border-[var(--border)] px-5 py-3 text-[10px] text-muted">
        v0.1.0 · Phase 1 scaffold
      </div>
    </aside>
  );
}
