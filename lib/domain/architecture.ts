/**
 * Pure domain rules for the Architecture Workspace (EDA Map). No Prisma, no I/O.
 * UI, reports, and exports all consume these so the numbers never diverge.
 * All date logic uses the Asia/Jakarta calendar day (YYYY-MM-DD string compare).
 */

// --- Vocabularies -----------------------------------------------------------
export const CRITICALITY = ["CRITICAL", "HIGH", "MODERATE", "NON_CRITICAL"] as const;
export const NODE_STATUS = ["PLANNED", "IN_PROGRESS", "AT_RISK", "DONE"] as const;
export type Criticality = (typeof CRITICALITY)[number];
export type NodeStatus = (typeof NODE_STATUS)[number];

export const CRIT_RANK: Record<string, number> = { CRITICAL: 0, HIGH: 1, MODERATE: 2, NON_CRITICAL: 3 };
export const CRIT_LABEL: Record<string, string> = { CRITICAL: "Critical", HIGH: "High", MODERATE: "Moderate", NON_CRITICAL: "Non Critical" };
export const CRIT_LETTER: Record<string, string> = { CRITICAL: "C", HIGH: "H", MODERATE: "M", NON_CRITICAL: "N" };
export const STATUS_LABEL: Record<string, string> = { PLANNED: "Planned", IN_PROGRESS: "In Progress", AT_RISK: "At Risk", DONE: "Done" };
export const STATUS_GLYPH: Record<string, string> = { PLANNED: "○", IN_PROGRESS: "▶", AT_RISK: "!", DONE: "✓" };

/** CSS-variable colours (theme-aware) — single source for node + edge styling. */
export const CRIT_VAR: Record<string, string> = { CRITICAL: "var(--crit-c)", HIGH: "var(--crit-h)", MODERATE: "var(--crit-m)", NON_CRITICAL: "var(--crit-n)" };
export const STATUS_VAR: Record<string, string> = { DONE: "var(--st-done)", IN_PROGRESS: "var(--st-run)", AT_RISK: "var(--st-risk)", PLANNED: "var(--st-plan)" };

export type RagColor = "RED" | "AMBER" | "GREEN" | "NO_DATA";

// --- Minimal shapes the rules operate on ------------------------------------
export type ArchNodeLike = {
  id: string;
  projectId?: string | null;
  parentId: string | null;
  status: string | null;
  criticality: string | null;
  ownerStakeholderId: string | null;
  targetDate: Date | string | null;
};

export type RelLike = { sourceNodeId: string; targetNodeId: string };

// --- Dates ------------------------------------------------------------------
/** Today's calendar day in Asia/Jakarta as YYYY-MM-DD. */
export function jakartaToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now);
}

/** Normalize a Date|string to YYYY-MM-DD (UTC calendar day), or null. */
export function dateKey(d: Date | string | null | undefined): string | null {
  if (!d) return null;
  if (typeof d === "string") return d.length >= 10 ? d.slice(0, 10) : null;
  if (isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

// --- Item-level rules -------------------------------------------------------
export function isOverdue(n: ArchNodeLike, today: string = jakartaToday()): boolean {
  if (n.status === "DONE") return false;
  const t = dateKey(n.targetDate);
  return t !== null && t < today;
}

/** Overdue OR (not done, Critical/High, and missing PIC or target). */
export function needsAction(n: ArchNodeLike, today: string = jakartaToday()): boolean {
  if (isOverdue(n, today)) return true;
  if (n.status === "DONE") return false;
  const highCrit = n.criticality === "CRITICAL" || n.criticality === "HIGH";
  if (!highCrit) return false;
  return !n.ownerStakeholderId || !dateKey(n.targetDate);
}

export function percentComplete(items: ArchNodeLike[]): number {
  if (items.length === 0) return 0;
  const done = items.filter((n) => n.status === "DONE").length;
  return Math.round((done / items.length) * 100);
}

/** RAG for one project's items. Empty project => NO_DATA (not GREEN). */
export function projectRag(items: ArchNodeLike[], today: string = jakartaToday()): RagColor {
  if (items.length === 0) return "NO_DATA";
  const notDone = items.filter((n) => n.status !== "DONE");
  const redHit = notDone.some(
    (n) => n.criticality === "CRITICAL" && (n.status === "AT_RISK" || isOverdue(n, today)),
  );
  if (redHit) return "RED";
  const amberHit = notDone.some((n) => n.status === "AT_RISK" || isOverdue(n, today));
  return amberHit ? "AMBER" : "GREEN";
}

export const RAG_LABEL: Record<RagColor, string> = {
  RED: "Red",
  AMBER: "Amber",
  GREEN: "Green",
  NO_DATA: "No data",
};

// --- Tree helpers -----------------------------------------------------------
export function subtreeIds(nodeId: string, nodes: { id: string; parentId: string | null }[]): string[] {
  const childrenOf = new Map<string, string[]>();
  for (const n of nodes) {
    if (n.parentId) {
      const arr = childrenOf.get(n.parentId) ?? [];
      arr.push(n.id);
      childrenOf.set(n.parentId, arr);
    }
  }
  const out: string[] = [];
  const stack = [nodeId];
  while (stack.length) {
    const id = stack.pop()!;
    out.push(id);
    for (const c of childrenOf.get(id) ?? []) stack.push(c);
  }
  return out;
}

/**
 * Would re-parenting `nodeId` under `newParentId` create a cycle?
 * True if newParent is the node itself or inside the node's subtree.
 */
export function wouldCreateCycle(
  nodeId: string,
  newParentId: string,
  nodes: { id: string; parentId: string | null }[],
): boolean {
  if (nodeId === newParentId) return true;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  let cur: string | null = newParentId;
  const guard = new Set<string>();
  while (cur) {
    if (cur === nodeId) return true;
    if (guard.has(cur)) break; // defensive against pre-existing cycles
    guard.add(cur);
    cur = byId.get(cur)?.parentId ?? null;
  }
  return false;
}

// --- Impact analysis (downstream BFS over relationships) --------------------
/**
 * All node ids reachable downstream from `startId` following source->target
 * relationships (includes cross-project links since relationships reference
 * node ids regardless of project). Cycle-safe. Excludes the start node.
 */
export function impactDownstream(startId: string, rels: RelLike[]): string[] {
  const out = new Map<string, string[]>();
  for (const r of rels) {
    const arr = out.get(r.sourceNodeId) ?? [];
    arr.push(r.targetNodeId);
    out.set(r.sourceNodeId, arr);
  }
  const seen = new Set<string>([startId]);
  const queue = [startId];
  while (queue.length) {
    const id = queue.shift()!;
    for (const next of out.get(id) ?? []) {
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  seen.delete(startId);
  return [...seen];
}

// --- Top risks (for SteerCo report) -----------------------------------------
export type RiskEntry = {
  node: ArchNodeLike & { label: string };
  projectCode: string;
  hasOpenRiskOrIssue: boolean;
};

/** Not-done, Critical/High, and (At Risk OR overdue OR open Risk/Issue RAID). */
export function topRisks(entries: RiskEntry[], today: string = jakartaToday(), limit = 5): RiskEntry[] {
  return entries
    .filter((e) => {
      const n = e.node;
      if (n.status === "DONE") return false;
      if (n.criticality !== "CRITICAL" && n.criticality !== "HIGH") return false;
      return n.status === "AT_RISK" || isOverdue(n, today) || e.hasOpenRiskOrIssue;
    })
    .sort((a, b) => {
      const cr = (CRIT_RANK[a.node.criticality ?? ""] ?? 9) - (CRIT_RANK[b.node.criticality ?? ""] ?? 9);
      if (cr !== 0) return cr;
      return Number(isOverdue(b.node, today)) - Number(isOverdue(a.node, today));
    })
    .slice(0, limit);
}

/** Slip in days between baseline and target (target - baseline). */
export function slipDays(baseline: Date | string | null, target: Date | string | null): number {
  const b = dateKey(baseline);
  const t = dateKey(target);
  if (!b || !t) return 0;
  return Math.round((Date.parse(t) - Date.parse(b)) / 86_400_000);
}
