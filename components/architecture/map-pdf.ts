/**
 * Consultant-grade A3-landscape PDF of a project's Enterprise Data Map.
 * Always light / print-ready: title, subtitle, export date, KPI summary,
 * legend, the map image, and a "Confidential" footer with a page number.
 * Runs client-side (pdf-lib) — the map PNG is captured by the caller.
 */
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export type MapPdfKpis = { total: number; criticalOpen: number; atRisk: number; pctComplete: number; needsAction: number };

export type MapPdfOpts = {
  projectName: string;
  projectCode: string;
  date: string; // YYYY-MM-DD
  png: ArrayBuffer;
  kpis: MapPdfKpis;
};

// A3 landscape in points (1 pt = 1/72").
const W = 1190.55;
const H = 841.89;
const M = 42;

const INK = rgb(0.067, 0.094, 0.153); // #111827
const MUTE = rgb(0.337, 0.376, 0.455); // #566074
const LINE = rgb(0.84, 0.87, 0.91);
const ACCENT = rgb(0.059, 0.239, 0.431); // #0f3d6e
const CRIT = { c: rgb(0.706, 0.137, 0.094), h: rgb(0.71, 0.278, 0.031), m: rgb(0.522, 0.392, 0.016), n: rgb(0.4, 0.439, 0.52) };

export async function buildMapPdf(opts: MapPdfOpts): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([W, H]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const text = (s: string, x: number, y: number, size: number, f = font, color = INK) => page.drawText(s, { x, y, size, font: f, color });

  // --- Header -------------------------------------------------------------
  let y = H - M;
  text(`${opts.projectName} — Surrounding`, M, y - 16, 18, bold);
  const dateLabel = `Exported ${opts.date}`;
  text(dateLabel, W - M - font.widthOfTextAtSize(dateLabel, 10), y - 12, 10, font, MUTE);
  y -= 30;
  text("Enterprise Data Map · architecture landscape", M, y - 10, 10.5, font, MUTE);
  const codeLabel = opts.projectCode;
  text(codeLabel, W - M - bold.widthOfTextAtSize(codeLabel, 11), y - 10, 11, bold, ACCENT);
  y -= 24;

  // --- KPI strip ----------------------------------------------------------
  const kpis: [string, string][] = [
    ["Total items", String(opts.kpis.total)],
    ["Critical open", String(opts.kpis.criticalOpen)],
    ["At risk", String(opts.kpis.atRisk)],
    ["% complete", `${opts.kpis.pctComplete}%`],
    ["Needs action", String(opts.kpis.needsAction)],
  ];
  const cellW = (W - 2 * M - 4 * 10) / kpis.length;
  const cellH = 48;
  const kpiTop = y;
  kpis.forEach(([label, value], i) => {
    const x = M + i * (cellW + 10);
    page.drawRectangle({ x, y: kpiTop - cellH, width: cellW, height: cellH, borderColor: LINE, borderWidth: 1, color: rgb(0.965, 0.969, 0.976) });
    text(value, x + 12, kpiTop - 24, 20, bold);
    text(label, x + 12, kpiTop - 40, 9.5, font, MUTE);
  });
  y = kpiTop - cellH - 16;

  // --- Legend -------------------------------------------------------------
  const legendY = y;
  let lx = M;
  const chip = (letter: string, label: string, color: ReturnType<typeof rgb>) => {
    page.drawRectangle({ x: lx, y: legendY - 11, width: 12, height: 12, color });
    text(letter, lx + 3, legendY - 9, 8, bold, rgb(1, 1, 1));
    text(label, lx + 18, legendY - 9, 9, font, MUTE);
    lx += 18 + font.widthOfTextAtSize(label, 9) + 18;
  };
  chip("C", "Critical", CRIT.c); chip("H", "High", CRIT.h); chip("M", "Moderate", CRIT.m); chip("N", "Non-critical", CRIT.n);
  text("— hierarchy     - - dependency", lx, legendY - 9, 9, font, MUTE);
  y = legendY - 22;

  // --- Map image ----------------------------------------------------------
  const img = await pdf.embedPng(opts.png);
  const footerH = 30;
  const areaX = M, areaY = M + footerH, areaW = W - 2 * M, areaH = y - (M + footerH);
  const scale = Math.min(areaW / img.width, areaH / img.height);
  const iw = img.width * scale, ih = img.height * scale;
  page.drawImage(img, { x: areaX + (areaW - iw) / 2, y: areaY + (areaH - ih) / 2, width: iw, height: ih });

  // --- Footer -------------------------------------------------------------
  page.drawLine({ start: { x: M, y: M + footerH - 6 }, end: { x: W - M, y: M + footerH - 6 }, thickness: 0.75, color: LINE });
  text("Confidential — for internal use", M, M + footerH - 20, 9, font, MUTE);
  const pageLabel = "Page 1 / 1";
  text(pageLabel, (W - font.widthOfTextAtSize(pageLabel, 9)) / 2, M + footerH - 20, 9, font, MUTE);
  const gen = "IT Business Partner Workspace";
  text(gen, W - M - font.widthOfTextAtSize(gen, 9), M + footerH - 20, 9, font, MUTE);

  return pdf.save();
}
