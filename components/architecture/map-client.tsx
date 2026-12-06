"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import type { ArchitectureMapEngine } from "@/components/architecture/architecture-map-engine";

// React Flow must render client-side only (it touches the DOM on mount).
const Engine = dynamic(
  () => import("@/components/architecture/architecture-map-engine").then((m) => m.ArchitectureMapEngine),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[calc(100vh-7rem)] items-center justify-center text-sm text-muted">Loading map…</div>
    ),
  },
);

export function MapClient(props: ComponentProps<typeof ArchitectureMapEngine>) {
  return <Engine {...props} />;
}
