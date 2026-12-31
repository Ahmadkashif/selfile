/**
 * Compares the two customers worked out by hand with what the program writes in the court's real PDFs.
 * COURT_FORMS=/folder npm run paper:court     The PDFs stay in that folder.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fill } from "../../src/engine/fill.ts";
import { known } from "../../src/engine/editions/index.ts";
import type { Answers, FormId } from "../../src/engine/types.ts";
import { fillPdf, readFields } from "../../src/product/pdf.ts";
import { paperCases } from "./cases.ts";
import { find, type Page, readPages } from "./find.ts";
import { courtMap } from "../../tools/court-map.ts";
const from = process.env.COURT_FORMS; if (!from) throw new Error("Set COURT_FORMS to the folder with the court's PDFs.");
let bad = 0, good = 0; const key: Record<string, Record<string, Record<string, string | true>>> = {}, pages = {} as Record<FormId, Page[]>;
for (const f of Object.keys(courtMap) as FormId[]) pages[f] = await readPages(readFileSync(join(from, courtMap[f].file)));
for (const c of paperCases) {
  const marks = fill(c.answers as Answers), want: Record<string, Record<string, string | true>> = {};
  for (const l of c.lines) for (const m of l.marks) try { (want[m.form] ??= {})[find(pages[m.form][m.page - 1], m.at)] = m.value; } catch (e) { bad++; console.log(`${c.id}, ${l.asked}, ${m.form} p${m.page}: ${(e as Error).message}`); }
  for (const f of Object.keys(courtMap) as FormId[]) {
    const e = known(f, false)[0], got = await readFields(await fillPdf(readFileSync(join(from, courtMap[f].file)), e, marks[f], true));
    for (const n of new Set([...Object.keys(got), ...Object.keys(want[f] ?? {})])) { const w = want[f]?.[n] ?? "", g = got[n]; if (w === g) { good++; continue; } bad++; console.log(`${c.id} ${f} "${n}": paper ${JSON.stringify(w)}, program ${JSON.stringify(g)}`); }
  }
  key[c.id] = want;
}
console.log(`${good} fields the same, ${bad} different.`);
if (!bad) writeFileSync("tests/paper/court-fields.json", `${JSON.stringify(key, null, 1)}\n`); else process.exitCode = 1;
