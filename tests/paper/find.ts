/** Finds the field a person would write in, from the words printed on the page. It never looks at the field's hidden name. */
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { At } from "./cases.ts";
export type Box = { name: string; tick: boolean; x: number; y: number; w: number; h: number };
type Bit = { s: string; x: number; y: number; w: number };
export type Page = { rows: { y: number; text: string; at: number[] }[]; boxes: Box[] };
const same = (s: string) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');

export async function readPages(bytes: Uint8Array): Promise<Page[]> {
  const task = getDocument({ data: new Uint8Array(bytes), verbosity: 0, useSystemFonts: true }), doc = await task.promise, pages: Page[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n), bits: Bit[] = [];
    for (const i of (await page.getTextContent()).items) if ("str" in i && i.str.trim()) bits.push({ s: same(i.str), x: i.transform[4], y: i.transform[5], w: i.width });
    bits.sort((a, b) => b.y - a.y || a.x - b.x);
    const groups: Bit[][] = []; for (const b of bits) { const g = groups.find((g) => Math.abs(g[0].y - b.y) < 3); if (g) g.push(b); else groups.push([b]); }
    const rows = groups.map((g) => {
      g.sort((a, b) => a.x - b.x); let text = ""; const at: number[] = []; let end = -99;
      for (const b of g) { if (text && b.x - end > 1.2 && !text.endsWith(" ")) { text += " "; at.push(end); } [...b.s].forEach((c, i) => { if (/\s/.test(c) && text.endsWith(" ")) return; text += /\s/.test(c) ? " " : c; at.push(b.x + (b.w * i) / b.s.length); }); end = b.x + b.w; }
      return { y: g[0].y, text, at };
    });
    const boxes = (await page.getAnnotations()).filter((a) => a.fieldName).map((a): Box => ({ name: a.fieldName, tick: a.fieldType === "Btn", x: a.rect[0], y: a.rect[1], w: a.rect[2] - a.rect[0], h: a.rect[3] - a.rect[1] }));
    pages.push({ rows, boxes });
  }
  await task.destroy(); return pages;
}
function words(page: Page, phrase: string, nth = 1) {
  const p = same(phrase), hits = page.rows.flatMap((r) => [...r.text.matchAll(new RegExp((/^\w/.test(p) ? "(?<!\\w)" : "") + p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + (/\w$/.test(p) ? "(?!\\w)" : ""), "g"))].map((m) => ({ y: r.y, x: r.at[m.index], end: r.at[m.index + p.length - 1] })));
  if (!hits[nth - 1]) throw new Error(`"${phrase}" ${nth} is not printed on the page`); return hits[nth - 1];
}
const mid = (b: Box) => b.y + b.h / 2;
export function find(page: Page, at: At): string {
  const need = (b: Box | undefined, what: string) => { if (!b) throw new Error(`Nothing to write in for ${what}`); return b.name; };
  const lines = page.boxes.filter((b) => !b.tick), ticks = page.boxes.filter((b) => b.tick);
  if ("box" in at) { const w = words(page, at.box, at.nth); return need(ticks.filter((b) => Math.abs(mid(b) - w.y - 4) < 9 && b.x < w.x).sort((a, b) => b.x - a.x)[0], at.box); }
  if ("line" in at) { const w = words(page, at.line, at.nth); return need(lines.filter((b) => Math.abs(mid(b) - w.y - 4) < 9 && b.x + b.w > w.end + 5).sort((a, b) => a.x - b.x)[(at.col ?? 1) - 1], at.line); }
  if ("under" in at) { const w = words(page, at.under, at.nth); return need(lines.filter((b) => mid(b) < w.y - 1).sort((a, b) => mid(b) - mid(a) || a.x - b.x)[0], at.under); }
  if ("over" in at) { const w = words(page, at.over, at.nth); return need(lines.filter((b) => mid(b) > w.y + 4 && Math.abs(b.x - w.x) < 20).sort((a, b) => mid(a) - mid(b))[0], at.over); }
  const w = words(page, at.list, at.nth), rows: Box[][] = [];
  for (const b of [...lines].filter((b) => mid(b) < w.y + 11).sort((a, b) => mid(b) - mid(a))) { const r = rows.find((r) => Math.abs(mid(r[0]) - mid(b)) < 6); if (r) r.push(b); else rows.push([b]); }
  const row = rows[at.row - 1]; if (!row) throw new Error(`No row ${at.row} under ${at.list}`); row.sort((a, b) => a.x - b.x);
  const near = ticks.filter((b) => Math.abs(mid(b) - mid(row[0])) < 9 && b.x > Math.min(row[0].x, w.end)).sort((a, b) => a.x - b.x), i = at.col === "Party A" ? 0 : 1;
  if (at.col === "item") return row[0].name; if (at.col === "value") return row.at(-1)!.name;
  return need(near[i] ?? row[i + 1], `${at.list}, ${at.col}`);
}
