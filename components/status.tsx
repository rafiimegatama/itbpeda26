import { Badge } from "@/components/ui/badge";

type Variant = "default" | "positive" | "warning" | "danger" | "muted" | "proposed";

const HEALTH: Record<string, { label: string; variant: Variant }> = {
  ON_TRACK: { label: "On Track", variant: "positive" },
  AT_RISK: { label: "At Risk", variant: "warning" },
  OFF_TRACK: { label: "Off Track", variant: "danger" },
  ON_HOLD: { label: "On Hold", variant: "muted" },
  NOT_STARTED: { label: "Not Started", variant: "muted" },
};

const CONFIDENCE: Record<string, { label: string; variant: Variant }> = {
  CONFIRMED: { label: "Confirmed", variant: "positive" },
  ASSUMPTION: { label: "Assumption", variant: "warning" },
  PLACEHOLDER: { label: "Placeholder", variant: "muted" },
};

export function HealthBadge({ health }: { health: string }) {
  const h = HEALTH[health] ?? { label: health, variant: "muted" as Variant };
  return <Badge variant={h.variant}>{h.label}</Badge>;
}

export function ConfidenceBadge({ confidence }: { confidence: string }) {
  const c = CONFIDENCE[confidence] ?? { label: confidence, variant: "muted" as Variant };
  return <Badge variant={c.variant}>{c.label}</Badge>;
}

/** Thin progress bar. */
export function ProgressBar({ value }: { value: number }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--background)]">
      <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${v}%` }} />
    </div>
  );
}
