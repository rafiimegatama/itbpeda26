"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Select, Input } from "@/components/workspace/fields";
import { runAction } from "@/components/workspace/runner";
import { HEALTH_STATUS } from "@/lib/validation/schemas";
import { updateHealthAction } from "@/app/actions/workspace";

export function HealthControl({
  code,
  health,
  progress,
}: {
  code: string;
  health: string;
  progress: number;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [h, setH] = useState(health);
  const [p, setP] = useState(String(progress));

  function save() {
    setError(null);
    start(async () => {
      const err = await runAction(
        (c) => updateHealthAction(code, { health: h, progress: Number(p) }, c),
        () => router.refresh(),
      );
      if (err) setError(err);
    });
  }

  const dirty = h !== health || Number(p) !== progress;

  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="space-y-1">
        <span className="block text-xs text-muted">Health</span>
        <Select value={h} onChange={(e) => setH(e.target.value)}>
          {HEALTH_STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
      </label>
      <label className="space-y-1">
        <span className="block text-xs text-muted">Progress %</span>
        <Input type="number" min={0} max={100} value={p} onChange={(e) => setP(e.target.value)} className="w-24" />
      </label>
      <Button onClick={save} disabled={pending || !dirty}>Save health</Button>
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}
