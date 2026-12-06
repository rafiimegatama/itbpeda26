/** Pure layout for the architecture map. Virtual root id = ROOT_ID. */
export const ROOT_ID = "__root__";

export type LayoutNode = { id: string; parentId: string | null; isPinned: boolean; positionX: number; positionY: number };
export type XY = { x: number; y: number };

/** Node box used by both the layout (collision spacing) and edge anchoring. */
export const NODE_W = 184;
export const NODE_H = 46;
export const ROOT_W = 200;
export const ROOT_H = 54;

// Tree (horizontal) spacing — guarantees no overlap: gaps exceed the node box.
const X_GAP = 264; // > NODE_W
const Y_GAP = 66; // > NODE_H
// Radial spacing.
const RING_MIN = 206; // minimum radial distance between consecutive rings (> NODE_W)
const ARC_MIN = NODE_W + 40; // minimum centre spacing along a ring
const STRETCH_X = 1.12; // slight horizontal stretch (never reduces spacing)
const ANGSPAN = 2 * Math.PI;

/** Visible node ids given a collapsed set (a node is hidden if any ancestor is collapsed). */
export function visibleIds(nodes: LayoutNode[], collapsed: Set<string>): Set<string> {
  const childrenOf = new Map<string, string[]>();
  for (const n of nodes) {
    const key = n.parentId ?? ROOT_ID;
    const arr = childrenOf.get(key) ?? [];
    arr.push(n.id);
    childrenOf.set(key, arr);
  }
  const visible = new Set<string>();
  const walk = (id: string) => {
    for (const c of childrenOf.get(id) ?? []) {
      visible.add(c);
      if (!collapsed.has(c)) walk(c);
    }
  };
  walk(ROOT_ID);
  return visible;
}

/**
 * Compute positions for the virtual root + all visible nodes.
 * `mode` = "tree" (left→right) or "radial". Pinned nodes keep their stored X/Y.
 *
 * Radial is collision-free by construction: leaves get evenly-spaced angles,
 * each parent sits at the mean of its children's angles, and every ring's
 * radius is enlarged until the chord between the two closest nodes on it
 * clears the node box. For N flat leaves the ring simply grows with N, so the
 * 22 AIPL nodes (and 200 / 500-node test trees) never overlap.
 */
export function computeLayout(
  nodes: LayoutNode[],
  mode: "tree" | "radial",
  collapsed: Set<string>,
): Map<string, XY> {
  const visible = visibleIds(nodes, collapsed);
  const childrenOf = new Map<string, string[]>();
  for (const n of nodes) {
    if (!visible.has(n.id)) continue;
    const key = n.parentId ?? ROOT_ID;
    const arr = childrenOf.get(key) ?? [];
    arr.push(n.id);
    childrenOf.set(key, arr);
  }
  const openChildren = (id: string) => (collapsed.has(id) ? [] : childrenOf.get(id) ?? []);

  const pos = new Map<string, XY>();

  if (mode === "tree") {
    let leafY = 0;
    const walk = (id: string, depth: number): number => {
      const kids = openChildren(id);
      let y: number;
      if (kids.length === 0) {
        y = leafY;
        leafY += Y_GAP;
      } else {
        const ys = kids.map((k) => walk(k, depth + 1));
        y = (ys[0] + ys[ys.length - 1]) / 2;
      }
      pos.set(id, { x: depth * X_GAP, y });
      return y;
    };
    walk(ROOT_ID, 0);
  } else {
    // 1. angle per node (leaf order → even spacing; parent = mean of children).
    const leafCount = (id: string): number => {
      const kids = openChildren(id);
      return kids.length ? kids.reduce((a, k) => a + leafCount(k), 0) : 1;
    };
    const L = Math.max(1, leafCount(ROOT_ID));
    const angle = new Map<string, number>();
    const depth = new Map<string, number>();
    let leafIdx = 0;
    const assign = (id: string, d: number): number => {
      depth.set(id, d);
      const kids = openChildren(id);
      if (kids.length === 0) {
        const a = ((leafIdx + 0.5) / L) * ANGSPAN;
        leafIdx += 1;
        angle.set(id, a);
        return a;
      }
      const as = kids.map((k) => assign(k, d + 1));
      const a = (as[0] + as[as.length - 1]) / 2;
      angle.set(id, a);
      return a;
    };
    assign(ROOT_ID, 0);

    // 2. radius per depth: enlarge until the closest pair on the ring clears the box.
    const byDepth = new Map<number, string[]>();
    let maxDepth = 0;
    for (const id of visible) {
      const d = depth.get(id) ?? 1;
      maxDepth = Math.max(maxDepth, d);
      (byDepth.get(d) ?? byDepth.set(d, []).get(d)!).push(id);
    }
    const radiusAt = new Map<number, number>();
    let prev = 0;
    for (let d = 1; d <= maxDepth; d += 1) {
      const ids = (byDepth.get(d) ?? []).slice().sort((a, b) => angle.get(a)! - angle.get(b)!);
      let minGap = Infinity;
      for (let i = 1; i < ids.length; i += 1) minGap = Math.min(minGap, angle.get(ids[i])! - angle.get(ids[i - 1])!);
      if (ids.length >= 2) {
        const wrap = ANGSPAN - (angle.get(ids[ids.length - 1])! - angle.get(ids[0])!);
        minGap = Math.min(minGap, wrap);
      }
      // chord = 2r·sin(gap/2) ≥ ARC_MIN  ⇒  r ≥ ARC_MIN / (2·sin(gap/2))
      const fit = Number.isFinite(minGap) ? ARC_MIN / (2 * Math.max(1e-6, Math.sin(minGap / 2))) : 0;
      const r = Math.max(prev + RING_MIN, fit);
      radiusAt.set(d, r);
      prev = r;
    }

    pos.set(ROOT_ID, { x: 0, y: 0 });
    for (const id of visible) {
      const a = angle.get(id)!;
      const r = radiusAt.get(depth.get(id) ?? 1) ?? RING_MIN;
      pos.set(id, { x: Math.cos(a) * r * STRETCH_X, y: Math.sin(a) * r });
    }
  }

  // Pinned nodes override computed position.
  for (const n of nodes) {
    if (visible.has(n.id) && n.isPinned) pos.set(n.id, { x: n.positionX, y: n.positionY });
  }
  return pos;
}

/** Count hidden descendants of a collapsed node (for the "(+n)" badge). */
export function hiddenCount(id: string, nodes: LayoutNode[]): number {
  const childrenOf = new Map<string, string[]>();
  for (const n of nodes) {
    if (!n.parentId) continue;
    const arr = childrenOf.get(n.parentId) ?? [];
    arr.push(n.id);
    childrenOf.set(n.parentId, arr);
  }
  let count = 0;
  const walk = (x: string) => {
    for (const c of childrenOf.get(x) ?? []) {
      count++;
      walk(c);
    }
  };
  walk(id);
  return count;
}
