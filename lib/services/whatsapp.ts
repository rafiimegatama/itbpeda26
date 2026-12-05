import { prisma } from "@/lib/db";
import { ExtractedCandidate } from "@/lib/services/extraction";

/**
 * Deterministic WhatsApp text parser. Splits pasted conversation into messages,
 * then classifies each message into a structured candidate. It only extracts
 * text present in the paste — nothing is invented. Uncertain/missing fields are
 * flagged for review.
 */

export type ParsedMessage = { date?: string; author?: string; text: string };

const LINE_RE =
  /^\s*(?:\[?(\d{1,2}[\/.]\d{1,2}[\/.]\d{2,4})[,\s]+\d{1,2}:\d{2}(?::\d{2})?\s*(?:[AP]M)?\]?)\s*[-–]?\s*([^:]{1,40}?):\s*(.*)$/;

export function splitMessages(text: string): ParsedMessage[] {
  const lines = text.split(/\r?\n/);
  const msgs: ParsedMessage[] = [];
  for (const line of lines) {
    const m = line.match(LINE_RE);
    if (m) {
      msgs.push({ date: m[1], author: m[2].trim(), text: m[3].trim() });
    } else if (line.trim() && msgs.length > 0) {
      // continuation of previous message
      msgs[msgs.length - 1].text += " " + line.trim();
    } else if (line.trim()) {
      // plain line with no WhatsApp header — treat as standalone message
      msgs.push({ text: line.trim() });
    }
  }
  return msgs;
}

const SIGNALS: { type: ExtractedCandidate["itemType"]; re: RegExp }[] = [
  { type: "issue", re: /\b(blocker|blocked|issue|stuck|problem|can't|cannot)\b/i },
  { type: "risk", re: /\b(risk|concern|might slip|may delay)\b/i },
  { type: "decision", re: /\b(decided|agreed|approved|go with)\b/i },
  { type: "milestone", re: /\b(go[-\s]?live|milestone|deadline|launch|deliver by)\b/i },
  { type: "action", re: /\b(will|action|follow up|next step|todo|to do|please)\b/i },
  { type: "task", re: /\b(working on|developing|implementing|prepared|completed|done)\b/i },
  { type: "status", re: /\b(\d{1,3}\s?%|on track|in progress|delayed|at risk)\b/i },
];

export function classifyMessage(msg: ParsedMessage): ExtractedCandidate | null {
  const text = msg.text.trim();
  if (text.length < 4) return null;
  const sig = SIGNALS.find((s) => s.re.test(text));
  if (!sig) return null;

  const hasAuthor = Boolean(msg.author);
  const hasDate = Boolean(msg.date);
  // Confidence from signal presence, reduced when author/date missing.
  let confidence = 0.6;
  if (hasAuthor) confidence += 0.1;
  if (hasDate) confidence += 0.1;
  confidence = Math.min(0.9, confidence);

  const fields: Record<string, string | undefined> = {
    pic: msg.author,
    date: msg.date,
  };
  if (sig.type === "milestone") fields.name = text.slice(0, 180);
  else if (sig.type === "action") fields.description = text.slice(0, 180);
  else if (sig.type === "status") fields.summary = text.slice(0, 180);
  else fields.title = text.slice(0, 180);

  return {
    pageNumber: null,
    itemType: sig.type,
    rawSnippet: text.slice(0, 300),
    confidence,
    needsReview: confidence < 0.7 || !hasAuthor, // missing PIC → review
    fields,
  };
}

/** Parse + persist a ProgressUpdate with parsed candidates in parsedPayload. */
export async function createProgressUpdate(
  createdByUserId: string,
  rawText: string,
  projectId?: string,
) {
  const messages = splitMessages(rawText);
  const items = messages.map(classifyMessage).filter((x): x is ExtractedCandidate => x !== null);
  const avgConfidence =
    items.length === 0 ? 0 : items.reduce((s, i) => s + i.confidence, 0) / items.length;

  const pu = await prisma.progressUpdate.create({
    data: {
      rawText,
      projectId: projectId ?? null,
      parsedPayload: JSON.stringify({ messageCount: messages.length, items }),
      confidence: avgConfidence,
      sourceType: "WHATSAPP",
      createdByUserId,
    },
  });
  return { id: pu.id, items, messageCount: messages.length };
}

export async function getProgressUpdate(id: string) {
  const pu = await prisma.progressUpdate.findUnique({ where: { id } });
  if (!pu) return null;
  const parsed = JSON.parse(pu.parsedPayload) as { messageCount: number; items: ExtractedCandidate[] };
  return { ...pu, parsed };
}

export async function listProgressUpdates(limit = 20) {
  return prisma.progressUpdate.findMany({ orderBy: { createdAt: "desc" }, take: limit });
}
