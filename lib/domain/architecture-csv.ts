/**
 * Pure CSV logic for surrounding import/export. No Prisma. Mirrors the prototype
 * semantics: the `dependensi` column on row X lists items that X INFLUENCES
 * (X -> item). Delimiter auto-detected; values never guessed — unknowns warn.
 */

export const CSV_COLUMNS = ["nama", "induk", "kekritisan", "status", "target", "pic", "catatan", "dependensi"] as const;
export const MAX_DATA_ROWS = 300;

// --- Parse ------------------------------------------------------------------
export function detectDelimiter(firstLine: string): string {
  return ["\t", ";", ","].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];
}

/** RFC-ish CSV parse with quotes, BOM strip, auto delimiter. Returns rows of cells. */
export function parseCsv(text: string): string[][] {
  text = text.replace(/^﻿/, "");
  const firstLine = text.split("\n")[0] ?? "";
  const sep = detectDelimiter(firstLine);
  const rows: string[][] = [];
  let row: string[] = [];
  let v = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c !== '"') v += c;
      else if (text[i + 1] === '"') {
        v += '"';
        i++;
      } else q = false;
    } else if (c === '"' && v === "") q = true;
    else if (c === sep) {
      row.push(v);
      v = "";
    } else if (c === "\n") {
      row.push(v);
      rows.push(row);
      row = [];
      v = "";
    } else if (c !== "\r") v += c;
  }
  row.push(v);
  rows.push(row);
  return rows.filter((r) => r.some((x) => x.trim() !== ""));
}

// --- Export (formula-injection safe) ----------------------------------------
export function csvQuote(value: unknown): string {
  let v = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; // neutralize formula injection
  return /[",;\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
}

export function toCsv(rows: unknown[][]): string {
  return rows.map((r) => r.map(csvQuote).join(",")).join("\r\n");
}

// --- Value mapping (Indonesian + English accepted) --------------------------
const CRIT_MAP: Record<string, string> = {
  critical: "CRITICAL",
  high: "HIGH",
  moderate: "MODERATE",
  noncritical: "NON_CRITICAL",
};
const STATUS_MAP: Record<string, string> = {
  selesai: "DONE",
  done: "DONE",
  berjalan: "IN_PROGRESS",
  run: "IN_PROGRESS",
  "in progress": "IN_PROGRESS",
  inprogress: "IN_PROGRESS",
  berisiko: "AT_RISK",
  risk: "AT_RISK",
  atrisk: "AT_RISK",
  "at risk": "AT_RISK",
  blocked: "AT_RISK",
  direncanakan: "PLANNED",
  plan: "PLANNED",
  planned: "PLANNED",
};

export function mapCriticality(raw: string): string | null {
  return CRIT_MAP[raw.trim().toLowerCase().replace(/[\s_-]/g, "")] ?? null;
}
export function mapStatus(raw: string): string | null {
  return STATUS_MAP[raw.trim().toLowerCase()] ?? STATUS_MAP[raw.trim().toLowerCase().replace(/[\s_-]/g, "")] ?? null;
}
export function isIsoDate(v: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v));
}

// --- Normalize rows ---------------------------------------------------------
export type CsvRecord = {
  line: number;
  name: string;
  parent?: string;
  criticality?: string;
  status?: string;
  target?: string;
  pic?: string;
  note?: string;
  deps: string[];
};

export type NormalizeResult = { records: CsvRecord[]; warnings: string[]; error?: string };

export function normalizeRows(rows: string[][]): NormalizeResult {
  const warnings: string[] = [];
  if (rows.length === 0) return { records: [], warnings, error: "File is empty." };
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const at = (k: string) => head.indexOf(k);
  if (at("nama") < 0) return { records: [], warnings, error: 'Header row must include at least "nama".' };
  const dataRows = rows.slice(1);
  if (dataRows.length > MAX_DATA_ROWS) return { records: [], warnings, error: `Max ${MAX_DATA_ROWS} data rows per import.` };

  const records: CsvRecord[] = [];
  const seen = new Set<string>();
  dataRows.forEach((r, i) => {
    const line = i + 2;
    const get = (k: string) => (at(k) < 0 ? "" : (r[at(k)] ?? "").trim());
    const name = get("nama").slice(0, 60);
    if (!name) {
      warnings.push(`Row ${line}: empty name, skipped.`);
      return;
    }
    const key = name.toLowerCase();
    if (seen.has(key)) warnings.push(`Row ${line}: "${name}" appears twice; last one wins.`);
    seen.add(key);

    const rec: CsvRecord = { line, name, deps: [] };
    const induk = get("induk").slice(0, 60);
    if (induk) rec.parent = induk;

    const cr = get("kekritisan");
    if (cr) {
      const m = mapCriticality(cr);
      if (!m) warnings.push(`Row ${line}: criticality "${cr}" not recognized, left unchanged.`);
      else rec.criticality = m;
    }
    const st = get("status");
    if (st) {
      const m = mapStatus(st);
      if (!m) warnings.push(`Row ${line}: status "${st}" not recognized, left unchanged.`);
      else rec.status = m;
    }
    const tg = get("target");
    if (tg) {
      if (!isIsoDate(tg)) warnings.push(`Row ${line}: target "${tg}" must be YYYY-MM-DD, left unchanged.`);
      else rec.target = tg;
    }
    const pic = get("pic");
    if (pic) rec.pic = pic;
    const note = get("catatan");
    if (note) rec.note = note;
    rec.deps = get("dependensi")
      .split("|")
      .map((d) => d.trim())
      .filter(Boolean);
    records.push(rec);
  });
  return { records, warnings };
}

// --- Plan (diff against existing, by name) ----------------------------------
export type ExistingNode = {
  id: string;
  name: string;
  parentId: string | null;
  criticality: string | null;
  status: string | null;
  ownerName: string | null;
  target: string | null;
  note: string | null;
};

export type ImportPlan = {
  creates: { key: string; name: string; parentKey: string | null; criticality?: string; status?: string; target?: string; pic?: string; note?: string }[];
  updates: { id: string; name: string; changes: Record<string, string> }[];
  deletes: string[]; // ids removed (replace mode)
  links: { fromKey: string; toKey: string }[]; // key = lowercased name
  warnings: string[];
};

/**
 * Build an import plan. `mode` = merge (upsert by name) | replace (delete all
 * existing, create from CSV). Parent/link resolution is by lowercased name.
 * Cycles in parent chains are warned and the parent is ignored.
 */
export function planImport(existing: ExistingNode[], norm: NormalizeResult, mode: "merge" | "replace"): ImportPlan {
  const warnings = [...norm.warnings];
  const plan: ImportPlan = { creates: [], updates: [], deletes: [], links: [], warnings };
  if (norm.error) return plan;

  const k = (s: string) => s.trim().toLowerCase();
  const existByKey = new Map(existing.map((n) => [k(n.name), n]));
  const nameById = new Map(existing.map((n) => [n.id, n.name]));

  if (mode === "replace") plan.deletes = existing.map((n) => n.id);

  // Which keys will exist after apply (for parent/link resolution + cycle check).
  const futureParent = new Map<string, string | null>(); // key -> parentKey
  const recByKey = new Map<string, CsvRecord>();
  for (const rec of norm.records) recByKey.set(k(rec.name), rec);

  for (const rec of norm.records) {
    const key = k(rec.name);
    const parentKey = rec.parent ? k(rec.parent) : null;
    if (parentKey && !recByKey.has(parentKey) && !existByKey.has(parentKey) && mode === "merge") {
      // parent will be auto-created as a new top-level node
    }
    futureParent.set(key, parentKey ?? null);
  }

  // Cycle detection over futureParent (CSV-defined parents only).
  const hasCycle = (start: string): boolean => {
    let cur: string | null = futureParent.get(start) ?? null;
    const guard = new Set<string>([start]);
    while (cur) {
      if (guard.has(cur)) return true;
      guard.add(cur);
      cur = futureParent.get(cur) ?? null;
    }
    return false;
  };

  const existingForDiff = mode === "replace" ? new Map<string, ExistingNode>() : existByKey;

  for (const rec of norm.records) {
    const key = k(rec.name);
    let parentKey = rec.parent ? k(rec.parent) : null;
    if (parentKey && hasCycle(key)) {
      warnings.push(`Row ${rec.line}: parent "${rec.parent}" creates a cycle, parent ignored.`);
      parentKey = null;
      futureParent.set(key, null);
    }

    const existingNode = existingForDiff.get(key);
    if (existingNode) {
      const changes: Record<string, string> = {};
      if (rec.criticality && rec.criticality !== existingNode.criticality) changes.criticality = rec.criticality;
      if (rec.status && rec.status !== existingNode.status) changes.status = rec.status;
      if (rec.target && rec.target !== existingNode.target) changes.target = rec.target;
      if (rec.pic && rec.pic !== existingNode.ownerName) changes.pic = rec.pic;
      if (rec.note && rec.note !== existingNode.note) changes.note = rec.note;
      if (rec.parent !== undefined) {
        const curParentName = existingNode.parentId ? k(nameById.get(existingNode.parentId) ?? "") : null;
        if (parentKey !== curParentName) changes.parentKey = parentKey ?? "";
      }
      if (Object.keys(changes).length) plan.updates.push({ id: existingNode.id, name: rec.name, changes });
    } else {
      plan.creates.push({
        key,
        name: rec.name,
        parentKey,
        criticality: rec.criticality,
        status: rec.status,
        target: rec.target,
        pic: rec.pic,
        note: rec.note,
      });
    }

    // Links: X influences each dep (X -> dep)
    for (const dep of rec.deps) {
      const depKey = k(dep);
      if (depKey === key) {
        warnings.push(`Row ${rec.line}: dependency "${dep}" points to itself, ignored.`);
        continue;
      }
      if (!recByKey.has(depKey) && !(mode === "merge" && existByKey.has(depKey))) {
        warnings.push(`Row ${rec.line}: dependency "${dep}" not found.`);
        continue;
      }
      plan.links.push({ fromKey: key, toKey: depKey });
    }
  }

  return plan;
}
