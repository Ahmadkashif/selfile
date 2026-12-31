/**
 * Reads the court's blank PDFs from a folder outside this one and writes where each box is.
 * Run it when the court brings out a new form: COURT_FORMS=/folder node tools/editions.ts
 * The PDFs themselves are never kept here.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PDFDocument, type PDFField } from "pdf-lib";
import { sources } from "../src/engine/court.ts";
import type { Edition, FormId, Place } from "../src/engine/types.ts";
import { courtMap } from "./court-map.ts";

const r = (n: number) => Math.round(n * 10) / 10;
export async function edition(form: FormId, bytes: Uint8Array, slots: Record<string, string>, empty: Record<string, string>, given: { number: string; date: string; practice?: true }): Promise<Edition> {
  const pdf = await PDFDocument.load(bytes), pages = pdf.getPages(), byName = new Map(pdf.getForm().getFields().map((f) => [f.getName(), f] as const));
  const pageOf = (f: PDFField) => { const w = f.acroField.getWidgets()[0], ref = w.P()?.toString(); return pages.findIndex((p) => p.ref.toString() === ref) + 1 || pages.findIndex((p) => p.node.Annots()?.asArray().some((x) => pdf.context.lookup(x) === w.dict)) + 1; };
  const place = (name: string): Place => { const f = byName.get(name); if (!f) throw new Error(`${form}: no field called "${name}"`); const b = f.acroField.getWidgets()[0].getRectangle(); return [name, pageOf(f), r(b.x), r(b.y), r(b.width), r(b.height)]; };
  const map = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, place(v)]));
  const names = [...Object.values(slots), ...Object.values(empty)], twice = names.filter((n, i) => names.indexOf(n) !== i);
  if (twice.length) throw new Error(`${form}: used twice: ${twice}`);
  const spare = [...byName.keys()].filter((n) => !names.includes(n)); if (spare.length) console.log(form, "fields we never write in:", spare.join(" | "));
  return { form, ...given, sha256: createHash("sha256").update(bytes).digest("hex"), pages: pages.map((p) => [r(p.getWidth()), r(p.getHeight())]), slots: map(slots), empty: map(empty) };
}
if (process.argv[1]?.endsWith("editions.ts")) {
  const from = process.env.COURT_FORMS; if (!from) throw new Error("Set COURT_FORMS to the folder with the court's PDFs.");
  const all: Edition[] = [];
  for (const [form, m] of Object.entries(courtMap) as [FormId, (typeof courtMap)[FormId]][]) all.push(await edition(form, readFileSync(join(from, m.file)), m.slots, m.empty, { number: sources[form].number, date: sources[form].date }));
  writeFileSync("src/engine/editions/court.json", `[\n${all.map((e) => JSON.stringify(e)).join(",\n")}\n]\n`);
  console.log(all.map((e) => `${e.form} ${Object.keys(e.slots).length}`).join(", "));
}
