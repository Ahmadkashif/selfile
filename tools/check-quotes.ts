/** Looks for every line we quote in the court's own papers, letter for letter. Only spaces and the shape of quote marks may differ. COURT_FORMS=/folder npm run quotes:court */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { quotes, sources } from "../src/engine/court.ts";
import { dontKnow, optionsOf, parts, questions } from "../src/engine/questions.ts";
import type { SourceId, Words } from "../src/engine/types.ts";
const from = process.env.COURT_FORMS; if (!from) throw new Error("Set COURT_FORMS to the folder with the court's PDFs.");
const flat = (s: string) => s.replace(/[’‘´`]/g, "'").replace(/[“”]/g, '"').replace(/[\s_\u00ad]+|\[x\]|[☐☒□■•]/g, "").normalize("NFC");
const text = (link?: string) => { const p = link?.endsWith(".pdf") && join(from, link.split("/").at(-1)!); return p && existsSync(p) ? ["-raw", "-layout"].map((m) => flat(execFileSync("pdftotext", [m, p, "-"], { encoding: "utf8" }).replace(/\n[^\n]*(?:©|Page \d+ of \d+|ALL RIGHTS)[^\n]*/g, "\n"))) : null; };
const papers = Object.fromEntries((Object.keys(sources) as SourceId[]).map((s) => [s, { en: text(sources[s].link), es: text(sources[s].linkEs) }])) as Record<SourceId, { en: string[] | null; es: string[] | null }>;
let good = 0, bad = 0, unread = 0;
function look(where: string, w: Words, s: SourceId) {
  if (w.own) return;
  for (const l of ["en", "es"] as const) { const line = w[l]; if (!line) continue; const p = papers[s][l]; if (!p) { unread++; console.log(`by hand  ${where} ${l} (${s})`); continue; }
    const miss = line.split("…").map((x) => flat(x)).filter((x) => x && !p.some((t) => t.includes(x))); if (miss.length) { bad++; console.log(`NOT FOUND ${where} ${l} (${s}): ${line.slice(0, 160)}`); } else good++; }
}
for (const [k, v] of Object.entries(quotes)) look(k, v.words, v.from);
for (const q of questions) { look(q.id, q.ask, q.from ?? q.form); for (const o of [...(q.kind === "fields" ? q.fields : optionsOf(q))]) look(`${q.id}.${o.id}`, o.words, q.form); }
for (const p of parts) look(p.id, p.name, p.form); look("dontKnow", dontKnow, "petition");
console.log(`${good} lines found, ${bad} not found, ${unread} on web pages to read by hand.`); process.exitCode = bad ? 1 : 0;
