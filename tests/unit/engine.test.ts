import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { asked, check, fill, formIds, lay, type Answers, type FormId, optionsOf, questionById, questions, said, short, sources, type Office } from "@/engine";
import { editions, known } from "@/engine/editions";
import { fillPdf, readFields, sha256 } from "@/product/pdf";
import { paperCases } from "../paper/cases.ts";
import courtFields from "../paper/court-fields.json";

const [marisol, osei] = paperCases.map((c) => c.answers as Answers);
const office: Office = { worksheet: false, agreement: false, forms: {}, today: "2027-01-01" };
const blank = (f: FormId) => new Uint8Array(readFileSync(`assets/practice/${f}.pdf`));
const pick = (...picks: string[]) => ({ picks });
const ids = (a: Answers, o = office) => check(a, o).filter((f) => f.kind !== "open").map((f) => f.id);

describe("the two customers worked out by hand", () => {
  // court-fields.json holds the fields that `npm run paper:court` found from the printed words of the court's own PDFs.
  test.each(paperCases.map((c) => [c.id, c] as const))("%s: every box on the court's six forms", (id, c) => {
    const marks = fill(c.answers as Answers), key = (courtFields as unknown as Record<string, Record<string, Record<string, string | true>>>)[id];
    for (const f of formIds) {
      const e = known(f, false)[0], { ticks, lines, unfit } = lay(marks[f], e); expect(unfit).toEqual([]);
      expect(Object.fromEntries([...ticks.map((s) => [e.slots[s][0], true]), ...lines.map((l) => [e.slots[l.slot][0], l.text])])).toEqual(key[f] ?? {});
    }
  });
  test.each(paperCases.map((c) => [c.id, c] as const))("%s: the practice PDFs, read back", async (_, c) => {
    const marks = fill(c.answers as Answers);
    for (const f of formIds) {
      const e = known(f, true)[0], got = await readFields(await fillPdf(blank(f), e, marks[f], true)), { ticks, lines } = lay(marks[f], e), want = Object.fromEntries([...ticks.map((s) => [e.slots[s][0], true]), ...lines.map((l) => [e.slots[l.slot][0], l.text])]);
      for (const [k, v] of Object.entries(got)) expect([f, k, v]).toEqual([f, k, want[k] ?? ""]);
    }
  });
});

describe("filling in", () => {
  test("nothing is ever marked without an answer, and every mark names its question", () => {
    for (const f of formIds) expect(fill({})[f]).toEqual([]);
    for (const f of formIds) for (const m of fill(marisol)[f]) expect(marisol[m.q]).toBeTruthy();
  });
  test("\"I don't know\" writes nothing for that question", () => {
    for (const q of asked(marisol)) for (const f of formIds) expect(fill({ ...marisol, [q.id]: { unknown: true } })[f].filter((m) => m.q === q.id)).toEqual([]);
  });
  test("every choice on every question puts down a mark of its own, or is one of the choices that leaves boxes empty", () => {
    const base = { ...marisol, ...osei };
    for (const q of questions) for (const o of optionsOf(q)) {
      const without = JSON.stringify(fill({ ...base, [q.id]: undefined })), withIt = JSON.stringify(fill({ ...base, [q.id]: pick(o.id) }));
      const gates = ["children", "askName", "askOther", "address"].includes(q.id);
      if (o.id === "leave" || (o.id === "none" && q.id !== "separateDebts")) { if (!q.when) expect([q.id, o.id, withIt === without]).toEqual([q.id, o.id, true]); } else if (!gates) expect([q.id, o.id, q.when && !q.when(base) ? true : withIt !== without]).toEqual([q.id, o.id, true]);
    }
  });
  test("an answer to a question that has gone away stays off the paper", () => expect(fill({ ...marisol, property: pick("not") }).petition.some((m) => m.slot.startsWith("furniture"))).toBe(false));
  test("a protected address is not written anywhere", () => {
    const a = { ...marisol, address: pick("protected") }, all = JSON.stringify(fill(a));
    for (const s of ["1820", "85007", "0142"]) expect(all).not.toContain(s);
    expect(fill(a).cover.filter((m) => /^me\.(street|city|phone)$/.test(m.slot))).toEqual([]);
  });
  test("the court's text about a private address comes before any address is asked for", () => {
    const at = questions.findIndex((q) => q.id === "address"), first = questions.findIndex((q) => q.kind === "fields" && q.fields.some((f) => /address|domicilio/i.test(f.words.en)));
    expect(questions[at].help.length).toBeGreaterThan(0); expect(at).toBeGreaterThanOrEqual(0); expect(first).toBeGreaterThan(at);
    expect(questions[at].help.map((h) => h.words.en).join(" ")).toMatch(/protected/i);
  });
  test("the lines that must stay empty stay empty", async () => {
    for (const f of formIds) { const e = known(f, true)[0], got = await readFields(await fillPdf(blank(f), e, fill(marisol)[f], false)); for (const [n] of Object.values(e.empty)) expect(got[n]).toBe(""); }
  });
  test("words too long for the line, and letters the form's type can't show, are reported and never cut", () => {
    const e = known("petition", false)[0], long = "W".repeat(90);
    expect(lay([{ slot: "me.job", value: long, q: "me" }], e)).toEqual({ ticks: [], lines: [], unfit: [{ slot: "me.job", q: "me", why: "long" }] });
    expect(lay([{ slot: "me.name", value: "Nguyễn Thị", q: "names" }], e).unfit).toEqual([{ slot: "me.name", q: "names", why: "letters" }]);
    expect(lay([{ slot: "me.name", value: "José Peña", q: "names" }], e).unfit).toEqual([]);
    const words = "one two three four five six seven eight nine ten ".repeat(8).trim(), l = lay([{ slot: "ask.other", value: words, q: "x" }], e);
    expect(l.lines.length).toBeGreaterThan(1); expect(l.lines.map((x) => x.text).join(" ")).toBe(words);
  });
  test("a file that is one byte different is not filled in", async () => { const b = blank("health"); b[b.length - 2] ^= 1; await expect(fillPdf(b, known("health", true)[0], [], true)).rejects.toThrow("not the version"); });
});

describe("checks", () => {
  test("the first customer has no open question and nothing the form says is wrong", () => expect(check(marisol, office).filter((f) => f.kind === "open")).toEqual([]));
  const at = (change: Answers, o = office) => ids({ ...marisol, ...change }, o);
  const row = (n: number, r = {}) => ({ rows: Array.from({ length: n }, (_, i) => ({ what: `Thing ${i + 1}`, who: "a" as const, value: "10", ...r })) });
  const planted: [string, Answers][] = [
    ["children", { children: pick("leave") }], ["covenant", { covenant: pick("leave") }], ["broken", { broken: pick("leave") }], ["conciliation", { conciliation: pick("leave") }], ["venue", { venue: pick("leave") }], ["ninety", { ninety: pick("none") }],
    ["ninety:me", { me: { fields: { born: "1981-04-17", job: "x", years: "0", months: "2" } } }], ["property", { property: pick("leave") }], ["debts", { debts: pick("leave") }],
    ["property:none", { furniture: { rows: [] }, others: { rows: [] }, pensions: { rows: [] }, vehicles: { rows: [] } }], ["debts:none", { debtList: { rows: [] } }], ["lines:furniture", { furniture: row(7) }], ["lines:debtList", { debtList: row(6) }], ["who:separateList", { separateList: row(1, { who: "" }) }], ["both:furniture", { furniture: row(1, { who: "both" }) }], ["value:separateList", { separateList: row(1, { value: "" }) }],
    ["pension", {}], ["separate:me", { separate: pick("meNone", "meSome") }], ["separate", { separate: pick("leave") }], ["separate:none", { separateList: { rows: [] } }], ["sepdebt:both", { separateDebts: pick("none", "meSome") }], ["sepdebt", { separateDebts: pick("leave") }],
    ["support", { support: pick("leave") }], ["support:who", { support: pick("entitled"), supportWho: pick("leave") }], ["support:why", { support: pick("entitled"), supportWhy: pick("leave") }], ["worksheet", { askSupport: pick("tick") }], ["support:c1", { askSupport: pick("tick") }], ["support:c2", { support: pick("entitled") }], ["support:c3", { support: pick("entitled"), supportWho: pick("a"), askSupport: pick("tick"), askSupportWho: pick("a") }],
    ["preg:A", { pregnancy: pick("aNot", "aIs") }], ["preg:parents", { pregnancy: pick("aIs"), parents: pick("leave") }], ["preg:both", { pregnancy: pick("aIs"), parents: pick("both", "bNot") }], ["agreement:copy", { agreement: pick("have") }], ["askDissolve", { askDissolve: pick("leave") }], ["askProperty", { askProperty: pick("leave") }], ["askDebts", { askDebts: pick("leave") }],
    ["lawyer", { lawyer: pick("leave") }], ["caseType", { caseType: pick("annulment") }], ["interpreter", { interpreter: pick("leave") }], ["describe", { spouseLooks: { fields: { height: "", weight: "", licence: "" } } }], ["protected", { address: pick("protected") }], ["marriage:date", { marriage: { fields: { date: "2028-01-01", place: "x" } } }], ["apart:date", { apart: { fields: { date: "2001-01-01" } } }],
  ];
  test.each(planted)("finds a planted %s", (id, change) => expect(at(change)).toContain(id));
  test("planted faults are not found in the case without them", () => expect(ids(marisol)).toEqual(["pension"]));
  test("the office's own papers clear the finding", () => { expect(ids(osei)).toContain("worksheet"); expect(ids(osei, { ...office, worksheet: true, agreement: true })).not.toContain("worksheet"); });
  test("items past the form's last line are named, never dropped quietly", () => expect(check({ ...marisol, furniture: row(8) }, office).find((f) => f.id === "lines:furniture")!.says).toContain("\"Thing 7\", \"Thing 8\""));
  test("no finding tells the customer what to choose", () => {
    const all = planted.flatMap(([, c]) => check({ ...marisol, ...c }, office)).concat(check({}, office), check(osei, office));
    for (const f of all) { expect(f.says).not.toMatch(/\b(should|must|needs? to|have to|has to|we suggest|recommend|choose|pick|usually|most people|instead|tick (the|this|one)|change (it|this|your))\b/i); if (f.kind === "form" && !f.id.startsWith("lines:")) expect([f.id, !!f.quote]).toEqual([f.id, true]); }
  });
});

describe("questions", () => {
  test("a question never carries a hint or a default, and always takes \"I don't know\"", () => {
    for (const q of questions) { expect(short[q.id]).toBeTruthy(); expect(Object.keys(q)).not.toContain("default"); expect(said(q, { unknown: true })).toBe("I don't know"); for (const o of optionsOf(q)) expect(Object.keys(o).sort()).toEqual(["id", "words"]); }
    expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length);
  });
  test("our own Spanish is marked as ours", () => { for (const q of questions) for (const w of [q.ask, ...optionsOf(q).map((o) => o.words)]) if (/^(Tick this|Leave th|This is true|This is not|Your )/.test(w.en)) expect(w.own).toBe(true); });
  test("each edition covers all the places, and the practice files match their checksums", () => {
    for (const f of formIds) { const [c] = known(f, false), [p] = known(f, true); expect(Object.keys(p.slots).sort()).toEqual(Object.keys(c.slots).sort()); expect(sha256(blank(f))).toBe(p.sha256); expect(c.date).toBe(sources[f].date); }
    expect(editions).toHaveLength(12); expect(questionById.get("furniture")).toMatchObject({ lines: 6 });
  });
});
