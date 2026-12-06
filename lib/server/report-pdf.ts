import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { ReportData } from "@/lib/services/architecture";

const PW = 842, PH = 595, M = 32;
const INK = rgb(0.07, 0.1, 0.15), MUTE = rgb(0.34, 0.38, 0.45), ACC = rgb(0.06, 0.24, 0.43), LINE = rgb(0.87, 0.89, 0.92);

/** SteerCo report as an A4-landscape PDF with selectable-text tables (light theme). */
export async function buildReportPdf(data: ReportData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  let page = pdf.addPage([PW, PH]);
  let y = PH - M;

  const text = (s: string, x: number, yy: number, size = 10, f: PDFFont = font, color = INK) =>
    page.drawText(s, { x, y: yy, size, font: f, color });
  const clip = (s: string, f: PDFFont, size: number, w: number) => {
    let out = s ?? "";
    while (out.length > 1 && f.widthOfTextAtSize(out, size) > w) out = out.slice(0, -2) + "…";
    return out;
  };
  const ensure = (need: number) => { if (y - need < M) { page = pdf.addPage([PW, PH]); y = PH - M; } };
  const heading = (s: string) => { ensure(28); y -= 18; text(s, M, y, 13, bold, ACC); y -= 10; };
  const rule = () => { page.drawLine({ start: { x: M, y }, end: { x: PW - M, y }, thickness: 0.5, color: LINE }); };
  const row = (cells: string[], widths: number[], headerRow = false) => {
    ensure(18);
    let x = M;
    cells.forEach((c, i) => { text(clip(c, headerRow ? bold : font, 9, widths[i] - 8), x + 2, y - 11, 9, headerRow ? bold : font, headerRow ? MUTE : INK); x += widths[i]; });
    y -= 16; rule();
  };

  text("Steering Committee — Enterprise Data Map", M, y, 16, bold, ACC); y -= 16;
  text(`Generated ${data.generatedAt} (Asia/Jakarta) · figures computed from node data`, M, y, 9, font, MUTE); y -= 6;

  heading("Portfolio status");
  const w1 = [230, 90, 90, 100, 120, 130];
  row(["Project", "RAG", "Complete", "Overdue", "Critical open", "Budget used"], w1, true);
  for (const p of data.projects) row([p.name, p.rag, `${p.pct}%`, String(p.overdue), String(p.criticalOpen), p.budgetUsedPct == null ? "—" : `${p.budgetUsedPct}%`], w1);

  heading("Top risks");
  const w2 = [180, 90, 120, 260, 128];
  row(["Item", "Project", "Criticality", "Condition", "PIC"], w2, true);
  if (data.topRisks.length === 0) row(["None.", "", "", "", ""], w2);
  for (const r of data.topRisks) row([r.label, r.projectCode, r.criticality, r.condition, r.owner], w2);

  heading("Decisions / actions needed");
  if (data.decisionsNeeded.length === 0) { ensure(16); text("None.", M, y - 11, 9, font, MUTE); y -= 16; }
  data.decisionsNeeded.forEach((s, i) => row([`${i + 1}. ${s}`], [PW - 2 * M]));

  return pdf.save();
}
