/**
 * Deterministic, heuristic extraction. It ONLY surfaces text that literally
 * appears in the source — it never invents content. Each candidate carries a
 * confidence and is flagged for human review. The classifier maps a line to at
 * most one item type based on keyword signals.
 */

export type ItemType = "task" | "milestone" | "risk" | "issue" | "decision" | "action" | "status";

export type ExtractedCandidate = {
  pageNumber: number | null;
  itemType: ItemType;
  rawSnippet: string;
  confidence: number; // 0..1
  needsReview: boolean;
  fields: Record<string, string | undefined>; // proposed fields (title/name/description/dueDate/status)
};

const KEYWORDS: { type: ItemType; re: RegExp; weight: number }[] = [
  { type: "milestone", re: /\b(milestone|go[-\s]?live|deadline|target date|launch)\b/i, weight: 0.7 },
  { type: "decision", re: /\b(decision|decided|agreed to|approved to|resolved that)\b/i, weight: 0.7 },
  { type: "risk", re: /\b(risk)\b/i, weight: 0.65 },
  { type: "issue", re: /\b(issue|blocker|blocked|problem|defect)\b/i, weight: 0.65 },
  { type: "action", re: /\b(action item|follow[-\s]?up|to[-\s]?do|next step)\b/i, weight: 0.6 },
  { type: "task", re: /\b(task|develop|implement|prepare|build|configure|deliver)\b/i, weight: 0.55 },
  { type: "status", re: /\b(\d{1,3}\s?%|in progress|completed|on track|at risk|off track|delayed)\b/i, weight: 0.5 },
];

const DATE_RE =
  /\b(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{4}-\d{2}-\d{2}|(?:\d{1,2}\s)?(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s?\d{2,4})\b/i;

function detectStatus(line: string): string | undefined {
  if (/\bcompleted|done\b/i.test(line)) return "DONE";
  if (/\bin progress\b/i.test(line)) return "IN_PROGRESS";
  if (/\bblocked|blocker\b/i.test(line)) return "BLOCKED";
  return undefined;
}

function truncate(s: string, n = 180): string {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1) + "…" : t;
}

/** Classify a single line into at most one candidate. */
function classifyLine(line: string, pageNumber: number | null): ExtractedCandidate | null {
  const clean = line.replace(/\s+/g, " ").trim();
  if (clean.length < 6) return null;

  let best: { type: ItemType; weight: number } | null = null;
  for (const k of KEYWORDS) {
    if (k.re.test(clean) && (!best || k.weight > best.weight)) best = { type: k.type, weight: k.weight };
  }
  if (!best) return null;

  const dateMatch = clean.match(DATE_RE);
  const status = detectStatus(clean);
  // Confidence: base weight, +0.1 if a date present (milestone/status), capped.
  let confidence = best.weight;
  if (dateMatch && (best.type === "milestone" || best.type === "status" || best.type === "task")) confidence += 0.1;
  confidence = Math.min(0.95, confidence);

  const fields: Record<string, string | undefined> = {};
  if (best.type === "milestone") {
    fields.name = truncate(clean);
    if (dateMatch) fields.dueDate = dateMatch[0];
  } else if (best.type === "action") {
    fields.description = truncate(clean);
  } else if (best.type === "status") {
    fields.summary = truncate(clean);
  } else {
    fields.title = truncate(clean);
    if (status) fields.status = status;
    if (dateMatch) fields.dueDate = dateMatch[0];
  }

  return {
    pageNumber,
    itemType: best.type,
    rawSnippet: truncate(clean, 300),
    confidence,
    needsReview: confidence < 0.7, // low confidence always needs review
    fields,
  };
}

/** Extract candidates from an array of page texts (index = page order). */
export function extractFromPages(pages: string[]): ExtractedCandidate[] {
  const out: ExtractedCandidate[] = [];
  pages.forEach((pageText, idx) => {
    const lines = pageText.split(/[\r\n]+|(?<=\.)\s{2,}/);
    for (const line of lines) {
      const c = classifyLine(line, idx + 1);
      if (c) out.push(c);
    }
  });
  return out;
}

/** Try to detect a reporting period label from the full text. */
export function detectReportingPeriod(text: string): string | undefined {
  const m =
    text.match(/\b(period|reporting period|as of|week of)\b[:\s]*([A-Za-z0-9 ,\/\-]{3,30})/i) ||
    text.match(/\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4})\b/i);
  return m ? (m[2] ?? m[1]).trim() : undefined;
}
