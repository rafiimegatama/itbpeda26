import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Construction } from "lucide-react";

/**
 * Honest placeholder for modules whose UI arrives in a later phase.
 * Prevents broken routes during scaffold while clearly stating the module
 * is NOT yet implemented (no faked functionality).
 */
export function ModulePlaceholder({
  title,
  phase,
  description,
}: {
  title: string;
  phase: number;
  description: string;
}) {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-center gap-3">
        <h1 className="text-2xl font-semibold text-cloud-white">{title}</h1>
        <Badge variant="muted">Planned · Phase {phase}</Badge>
      </div>
      <Card>
        <CardContent className="flex items-start gap-4 pt-6">
          <Construction className="mt-0.5 h-5 w-5 shrink-0 text-amber" />
          <div className="space-y-2">
            <p className="text-sm text-cloud-white">
              This module is scaffolded but not yet implemented.
            </p>
            <p className="text-sm text-muted">{description}</p>
            <p className="text-xs text-muted">
              Arrives in Phase {phase}. No functionality here is simulated.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
