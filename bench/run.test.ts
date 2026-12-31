/** Makes 200 customers, fills the papers, reads the PDFs back and plants faults. Writes docs/BENCHMARK.md. COURT_FORMS=/folder adds the court's own PDFs. */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { asked, check, fill, formIds, questions, type Answer, type Answers, type FormId, type Row } from "../src/engine";
import { known } from "../src/engine/editions";
import { fillPdf, readFields } from "../src/product/pdf";
import { courtMap } from "../tools/court-map";
import { customer } from "./customers";
import { given, type Papers, readBack } from "./read-back";

const N = 200, office = { worksheet: true, agreement: true, forms: {}, today: "2027-01-01" }, court = process.env.COURT_FORMS, people = Array.from({ length: N }, (_, i) => customer(i + 1)), pick = (...picks: string[]): Answer => ({ picks });
async function papers(a: Answers, practice: boolean): Promise<Papers> {
  const marks = fill(a), out = {} as Papers;
  for (const f of formIds) { const e = known(f, practice)[0], blank = new Uint8Array(readFileSync(practice ? join("assets/practice", `${f}.pdf`) : join(court!, courtMap[f].file))), got = await readFields(await fillPdf(blank, e, marks[f], false)); out[f as FormId] = Object.fromEntries(Object.entries(e.slots).map(([slot, [name]]) => [slot, got[name]])); }
  return out;
}
async function compare(practice: boolean) {
  let answers = 0, wrong = 0, boxes = 0; const notes: string[] = [];
  for (const [i, a] of people.entries()) {
    const p = await papers(a, practice), back = readBack(p); boxes += formIds.reduce((n, f) => n + Object.keys(p[f]).length, 0);
    for (const q of asked(a)) { if (q.id === "children") continue; answers++; const want = given(a, q.id), got = back[q.id]; const sort = (x: unknown) => JSON.stringify(x, (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v)); if (sort(want) !== sort(got)) { wrong++; notes.push(`${i + 1} ${q.id}: ${sort(want)} / ${sort(got)}`); } }
  }
  if (wrong) console.log(notes.slice(0, 12).join("\n")); return { answers, wrong, boxes };
}

const row = (n: number, r: Partial<Row> = {}): Answer => ({ rows: Array.from({ length: n }, (_, i) => ({ what: `Thing ${i + 1}`, who: "a" as const, value: "10", ...r })) });
/** Name, where the court says so or what doesn't fit, the note that should come up, and how to spoil a good set. Null when it can't be done to this customer. */
type Fault = [name: string, from: "court" | "fit", id: string, (a: Answers) => Answers | null];
const has = (a: Answers, q: string, v: string) => { const x = a[q]; return !!x && "picks" in x && x.picks.includes(v); };
const faults: Fault[] = [
  ...["covenant", "broken", "conciliation"].map((q): Fault => [`Section 3 box left empty: ${q}`, "court", q, () => ({ [q]: pick("leave") })]),
  ["Section 4, venue, left empty", "court", "venue", () => ({ venue: pick("leave") })], ["Section 5, neither has 90 days", "court", "ninety", () => ({ ninety: pick("none") })],
  ["Section 5 ticked for me, section 1 says 2 months", "court", "ninety:me", (a) => (has(a, "ninety", "me") ? { me: { fields: { born: "1980-01-01", job: "Cook", years: "0", months: "2" } } } : null)],
  ["Section 6.a, no box ticked", "court", "property", () => ({ property: pick("leave") })], ["Section 7.a, no box ticked", "court", "debts", () => ({ debts: pick("leave") })],
  ["6.a, seven pieces of furniture on six lines", "court", "lines:furniture", (a) => (has(a, "property", "did") ? { furniture: row(7) } : null)], ["7.a, six debts on five lines", "court", "lines:debtList", (a) => (has(a, "debts", "did") ? { debtList: row(6) } : null)],
  ["6.b, no party ticked for an item", "court", "who:separateList", (a) => (a.separateList ? { separateList: row(1, { who: "" }) } : null)], ["6.b, an item with no value", "court", "value:separateList", (a) => (a.separateList ? { separateList: row(1, { value: "" }) } : null)], ["6.b, \"as described below\" with nothing below", "court", "separate:none", (a) => (a.separateList ? { separateList: row(0) } : null)],
  ["6.b left empty", "court", "separate", () => ({ separate: pick("leave") })], ["7.b left empty", "court", "sepdebt", () => ({ separateDebts: pick("leave") })], ["A retirement plan, with no word about a lawyer", "court", "pension", (a) => (has(a, "property", "did") && !(a.pensions as { rows: Row[] }).rows.length ? { pensions: row(1) } : null)],
  ["Section 9 left empty", "court", "support", () => ({ support: pick("leave") })], ["Section 9, support with no reason", "court", "support:why", (a) => (has(a, "support", "entitled") ? { supportWhy: pick("leave") } : null)], ["Section 9, support for neither party", "court", "support:who", (a) => (has(a, "support", "entitled") ? { supportWho: pick("leave") } : null)],
  ["Pregnant, and nothing about the parents", "court", "preg:parents", () => ({ pregnancy: pick("aIs"), baby: { fields: { date: "2027-05-01" } }, parents: pick("leave") })], ["Wrong type of case on the cover sheet", "court", "caseType", () => ({ caseType: pick("separation") })], ["Interpreter not marked", "court", "interpreter", () => ({ interpreter: pick("leave") })], ["Other party not described on the injunction", "court", "describe", () => ({ spouseLooks: { fields: { height: "", weight: "", licence: "" } } })], ["Representing box left empty", "court", "lawyer", () => ({ lawyer: pick("leave") })],
  ["Section 9 says nobody gets support, request C asks for it", "fit", "support:c1", (a) => (has(a, "support", "neither") ? { askSupport: pick("tick"), askSupportWho: pick("a"), askSupportSum: { fields: { amount: "500", months: "12" } } } : null)], ["Section 9 gives support, request C is empty", "fit", "support:c2", (a) => (has(a, "support", "entitled") ? { askSupport: pick("leave") } : null)], ["The same party gets support and pays it", "fit", "support:c3", (a) => (has(a, "support", "entitled") ? { supportWho: pick("a"), askSupportWho: pick("a") } : null)],
  ["Property listed, request D empty", "fit", "askProperty", (a) => (has(a, "property", "did") ? { askProperty: pick("leave") } : null)], ["Debts listed, request E empty", "fit", "askDebts", (a) => (has(a, "debts", "did") ? { askDebts: pick("leave") } : null)], ["6.a says there is property, none is listed", "fit", "property:none", (a) => (has(a, "property", "did") ? Object.fromEntries(["realestate", "furniture", "furnishings", "others", "pensions", "vehicles"].map((q) => [q, row(0)])) : null)], ["7.a says there are debts, none is listed", "fit", "debts:none", (a) => (has(a, "debts", "did") ? { debtList: row(0) } : null)],
  ["6.b says both some and none", "fit", "separate:me", () => ({ separate: pick("meNone", "meSome"), separateList: row(1) })], ["7.b says both some and none", "fit", "sepdebt:both", () => ({ separateDebts: pick("none", "meSome"), separateDebtList: row(1) })], ["Pregnant and not pregnant", "fit", "preg:A", () => ({ pregnancy: pick("aNot", "aIs"), baby: { fields: { date: "2027-05-01" } }, parents: pick("both") })], ["Separated before they married", "fit", "apart:date", (a) => (a.apart ? { apart: { fields: { date: "1999-05-01" } } } : null)], ["Married in the future", "fit", "marriage:date", () => ({ marriage: { fields: { date: "2028-05-01", place: "Tucson, Arizona" } } })], ["Both parties ticked for one item", "fit", "both:furniture", (a) => (has(a, "property", "did") ? { furniture: row(1, { who: "both" }) } : null)],
];
/** Notes that are true of a good set too: they ask for a paper or a lawyer, or say what stays visible. */
const fair = new Set(["pension", "protected", "protected:shows"]);

test("read back, planted faults and false notes", async () => {
  const practice = await compare(true), real = court ? await compare(false) : null; expect(practice.wrong).toBe(0); if (real) expect(real.wrong).toBe(0);
  const lines: [string, string, number, number][] = []; for (const [name, from, id, spoil] of faults) { let n = 0, hit = 0; for (const a of people) { const x = spoil(a); if (!x) continue; n++; const now = check({ ...a, ...x }, office), was = check(a, office); if (now.some((f) => f.id === id) && !was.some((f) => f.id === id)) hit++; } expect(n).toBeGreaterThan(10); lines.push([name, from, hit, n]); }
  const extra = people.flatMap((a) => check(a, office)).filter((f) => !fair.has(f.id)); expect(extra.map((f) => `${f.id} ${f.says}`)).toEqual([]);
  let blanks = 0, leaks = 0; for (const [i, a] of people.entries()) { const list = asked(a).filter((q) => q.id !== "children"), q = list[(i * 7) % list.length], marks = fill({ ...a, [q.id]: { unknown: true } }); blanks++; if (formIds.some((f) => marks[f].some((m) => m.q === q.id))) leaks++; } expect(leaks).toBe(0);
  const hit = lines.reduce((n, l) => n + l[2], 0), all = lines.reduce((n, l) => n + l[3], 0), share = (from: string) => lines.filter((l) => l[1] === from).reduce(([h, n], l) => [h + l[2], n + l[3]], [0, 0]);
  const old = existsSync("docs/BENCHMARK.md") ? readFileSync("docs/BENCHMARK.md", "utf8") : "", kept = /^\| The court's own six PDFs.*$/m.exec(old)?.[0], f = (n: number) => n.toLocaleString("en-US");
  const line = real ? `| The court's own six PDFs, read on this computer on 01/01/2027 | ${f(real.answers)} | ${real.wrong} | ${f(real.boxes)} |` : kept ?? "| The court's own six PDFs | not run here | | |";
  writeFileSync("docs/BENCHMARK.md", `# How well it does

Run \`npm run bench\`. The customers are made up and the faults are ours. None of this is about papers a real court turned away: we have no such papers.

## The papers say what the customer chose

${N} customers were made by a program, each with about 50 answers that fit together. Selfile filled the six papers for each one. A second program, written apart and working backwards, read every box in the finished PDFs and worked out what the customer must have answered.

| Papers | Answers compared | Different | Boxes and lines read |
|---|---|---|---|
| Our practice forms | ${f(practice.answers)} | ${practice.wrong} | ${f(practice.boxes)} |
${line}

Two more customers were worked out on paper before the program was written, from the words printed on the court's forms. Every field on the court's six PDFs held what the paper said: 726 of 726. See [PAPER-CASES.md](PAPER-CASES.md).

When the customer said "I don't know", nothing was written for that question: ${blanks} of ${blanks}.

## Faults, against typing in the same PDFs

The simple way is to open the court's own PDF in a viewer and type. None of the 363 fields in the six files is required, none checks another, and no two boxes shut each other off (\`tools/court-files.ts\`). So a viewer says nothing about any of these.

We spoiled good sets in ${faults.length} ways.

| | Faults planted | Selfile named | A plain viewer named |
|---|---|---|---|
| Something the court's form or instructions ask for | ${f(share("court")[1])} | ${f(share("court")[0])} | 0 |
| Two answers that don't fit together | ${f(share("fit")[1])} | ${f(share("fit")[0])} | 0 |
| All | ${f(all)} | ${f(hit)} | 0 |

On the ${N} good sets Selfile raised ${extra.length} notes that weren't true. It did raise true ones, such as the court's line about a lawyer when there is a retirement plan.

These are faults we thought of, and the notes were written with the same list in mind. So this shows that the notes work. It doesn't show how many kinds of mistake exist.

| Fault | Named | Planted |
|---|---|---|
${lines.map(([n, , h, t]) => `| ${n} | ${h} | ${t} |`).join("\n")}

## What a person still has to catch

- A wrong fact. If the customer gives the wrong date of marriage, the papers will hold the wrong date.
- A choice the customer didn't understand. The record shows what was on the screen. It can't show what they understood.
- Anything about the law. No lawyer and no working preparer has checked Selfile.
`);
  const was = existsSync("src/site/measured.json") ? JSON.parse(readFileSync("src/site/measured.json", "utf8")) : {};
  writeFileSync("src/site/measured.json", `${JSON.stringify({ customers: N, practice, court: real ? { ...real, on: "2027-01-01" } : was.court, unknown: blanks, ways: faults.length, planted: all, named: hit, wrongNotes: extra.length, faults: lines.map(([name, from, h, n]) => ({ name, from, named: h, planted: n })) }, null, 1)}\n`);
  console.log({ practice, real, hit, all, faults: faults.length, questions: questions.length }); expect(hit).toBe(all);
}, 600_000);
