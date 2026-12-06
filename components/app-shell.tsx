"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

/**
 * The login route renders bare (no sidebar/topbar); every other route gets the
 * full workspace chrome. Sidebar and Topbar are server components rendered by
 * the root layout and handed in as props.
 */
export function AppShell({ children, sidebar, topbar }: { children: React.ReactNode; sidebar: React.ReactNode; topbar: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/login") return <>{children}</>;

  return (
    <div className="flex h-screen overflow-hidden">
      {sidebar}
      <div className="flex min-w-0 flex-1 flex-col">
        {topbar}
        <main className="flex-1 overflow-y-auto px-6 py-6">{children}</main>
      </div>
    </div>
  );
}
