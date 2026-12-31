import { asked, isPicked, picked, questionById, rowsOf, written } from "./questions.ts";
import type { Answers, FormId, Mark, Row } from "./types.ts";

/** 1981-04-17 becomes 04/17/1981, the way the cover sheet asks for it. */
export const usDate = (d = "") => (/^\d{4}-\d\d-\d\d$/.test(d) ? `${d.slice(5, 7)}/${d.slice(8)}/${d.slice(0, 4)}` : d);
export const sum = (v = "") => { const n = v.replace(/[$,\s]/g, ""); return /^\d+(\.\d{1,2})?$/.test(n) ? n.replace(/\B(?=(\d{3})+(?!\d))(?<!\.\d*)/g, ",") : v.trim(); };
export const lived = (w: Record<string, string>) => [[w.years, "year"], [w.months, "month"]].filter(([n]) => n && n !== "0").map(([n, u]) => `${n} ${u}${n === "1" ? "" : "s"}`).join(" ");

export const lists = { realestate: "land", furniture: "furniture", furnishings: "furnishings", others: "others", pensions: "pensions", vehicles: "vehicles", separateList: "sep", debtList: "debt", separateDebtList: "sepdebt" } as const;
const withHead: FormId[] = ["petition", "cover", "summons", "injunction", "creditors"];

/** Answers to questions that are asked now. An answer to a question that has gone away stays in the record and off the paper. */
export const live = (a: Answers): Answers => Object.fromEntries(asked(a).map((q) => [q.id, a[q.id]]));

/** Every mark on every form. A mark is only ever made from an answer, and it names that answer. */
export function fill(given: Answers): Record<FormId, Mark[]> {
  const a = live(given), out: Record<FormId, Mark[]> = { petition: [], cover: [], summons: [], injunction: [], health: [], creditors: [] };
  const put = (form: FormId, slot: string, value: string | boolean | undefined, q: string) => {
    const v = typeof value === "string" ? value.trim() : value;
    if (v) out[form].push({ slot, value: v, q });
  };
  const tick = (slot: string, q: string, ...ids: string[]) => put("petition", slot, isPicked(a, q, ...ids), q);

  const n = written(a, "names"), hide = isPicked(a, "address", "protected"), c = hide ? { street: "protected", city: "protected", phone: "protected" } as Record<string, string> : written(a, "contact"), cq = hide ? "address" : "contact";
  for (const form of withHead) {
    put(form, "head.name", n.me, "names"); put(form, "head.street", c.street, cq); put(form, "head.city", c.city, cq); put(form, "head.phone", c.phone, cq);
    put(form, "head.email", written(a, "email").email, "email"); put(form, "head.self", isPicked(a, "lawyer", "self"), "lawyer"); put(form, "head.attorney", isPicked(a, "lawyer", "attorney"), "lawyer");
  }
  for (const form of [...withHead, "health"] as FormId[]) { put(form, "a", n.me, "names"); put(form, "b", n.spouse, "names"); }

  const me = written(a, "me"), sp = written(a, "spouse"), m = written(a, "marriage");
  put("petition", "me.name", n.me, "names"); put("petition", "me.address", hide ? "protected" : [c.street, c.city].filter(Boolean).join(", "), cq);
  put("petition", "me.born", usDate(me.born), "me"); put("petition", "me.job", me.job, "me"); put("petition", "me.lived", lived(me), "me");
  put("petition", "sp.name", n.spouse, "names"); put("petition", "sp.address", sp.address, "spouse"); put("petition", "sp.born", usDate(sp.born), "spouse"); put("petition", "sp.job", sp.job, "spouse"); put("petition", "sp.lived", lived(sp), "spouse");
  put("petition", "marriage.date", usDate(m.date), "marriage"); put("petition", "marriage.place", m.place, "marriage");
  for (const q of ["covenant", "broken", "conciliation", "venue"]) tick(q, q, "tick");
  tick("ninety.me", "ninety", "me"); tick("ninety.spouse", "ninety", "spouse");

  tick("property.not", "property", "not"); tick("property.did", "property", "did"); tick("debts.not", "debts", "not"); tick("debts.did", "debts", "did");
  for (const [q, name] of Object.entries(lists)) {
    const { lines, list } = questionById.get(q) as { lines: number; list: string };
    const rows = rowsOf(a, q).slice(0, lines);
    // Land has a box for each line. The other headings in 6.a have one box each. The lists in 6.b and 7 have none.
    if (rows.length && !name.startsWith("sep") && name !== "debt" && name !== "land") put("petition", `${name}.on`, true, q);
    rows.forEach((r: Row, i) => {
      const at = `${name}.${i + 1}`;
      if (list === "land") { put("petition", `${at}.on`, true, q); put("petition", `${at}.legal`, r.legal, q); }
      put("petition", `${at}.what`, r.what, q); put("petition", `${at}.value`, sum(r.value), q);
      put("petition", `${at}.a`, r.who === "a" || r.who === "both", q); put("petition", `${at}.b`, r.who === "b" || r.who === "both", q);
      if (list === "car") for (const k of ["year", "model", "vin", "lien"] as const) put("petition", `${at}.${k}`, r[k], q);
    });
  }
  for (const id of picked(a, "separate")) if (id !== "leave") tick(`separate.${id}`, "separate", id);
  for (const id of picked(a, "separateDebts")) if (id !== "leave") tick(`separateDebts.${id}`, "separateDebts", id);

  tick("tax.after", "taxAfter", "tick"); tick("tax.before", "taxBefore", "joint", "separate"); tick("tax.joint", "taxBefore", "joint"); tick("tax.separate", "taxBefore", "separate");
  tick("support.neither", "support", "neither"); tick("support.entitled", "support", "entitled"); tick("support.a", "supportWho", "a"); tick("support.b", "supportWho", "b");
  for (const id of ["property", "earning", "child", "gave", "long"]) tick(`support.${id}`, "supportWhy", id);
  for (const id of ["aNot", "bNot", "aIs", "bIs"]) tick(`preg.${id}`, "pregnancy", id);
  put("petition", "preg.due", usDate(written(a, "baby").date), "baby"); tick("preg.both", "parents", "both"); tick("preg.pA", "parents", "aNot"); tick("preg.pB", "parents", "bNot");
  tick("agree.have", "agreement", "have"); tick("agree.not", "agreement", "not");

  tick("ask.dissolve", "askDissolve", "tick"); tick("ask.property", "askProperty", "tick"); tick("ask.debts", "askDebts", "tick"); tick("ask.separate", "askSeparate", "tick");
  for (const [k, v] of Object.entries(written(a, "askNameWords"))) put("petition", `name.${k}`, v, "askNameWords");
  tick("ask.support", "askSupport", "tick"); tick("ask.support.a", "askSupportWho", "a"); tick("ask.support.b", "askSupportWho", "b");
  const s = written(a, "askSupportSum"); put("petition", "ask.support.amount", sum(s.amount), "askSupportSum"); put("petition", "ask.support.months", s.months, "askSupportSum");
  put("petition", "ask.apart", usDate(written(a, "apart").date), "apart"); put("petition", "ask.other", written(a, "askOtherWords").words, "askOtherWords");

  put("summons", "to", n.spouse, "names");
  const type = picked(a, "caseType")[0]; if (type && type !== "leave") put("cover", `type.${type}`, true, "caseType");
  put("cover", "interpreter.no", isPicked(a, "interpreter", "no"), "interpreter"); put("cover", "interpreter.yes", isPicked(a, "interpreter", "yes"), "interpreter"); put("cover", "language", written(a, "language").language, "language");
  put("cover", "me.born", usDate(me.born), "me"); put("cover", "sp.born", usDate(sp.born), "spouse");
  // With the address protected, the cover sheet says to leave the mailing address off, so nothing is written there.
  if (!hide) { put("cover", "me.street", c.street, cq); put("cover", "me.city", c.city, cq); put("cover", "me.phone", c.phone, cq); }
  put("cover", "me.email", written(a, "email").email, "email");
  const theirs = written(a, "coverSpouseContact"); for (const k of ["street", "city", "phone", "email"]) put("cover", `sp.${k}`, theirs[k], "coverSpouseContact");
  for (const [who, base] of [["me", "coverMe"], ["sp", "coverSpouse"]] as const) {
    for (const g of ["male", "female"]) { put("cover", `${who}.${g}`, isPicked(a, base, g), base); put("injunction", `${who}.${g}`, isPicked(a, base, g), base); }
    for (const t of ["yes", "no"]) put("cover", `${who}.texts.${t}`, isPicked(a, `${base}Texts`, t), `${base}Texts`);
    const w = written(a, `${base}Work`); for (const k of ["name", "street", "city", "phone", "fax"]) put("cover", `${who}.work.${k}`, w[k], `${base}Work`);
  }
  put("injunction", "me.name", n.me, "names"); put("injunction", "sp.name", n.spouse, "names"); put("injunction", "me.born", usDate(me.born), "me"); put("injunction", "sp.born", usDate(sp.born), "spouse");
  for (const [who, q] of [["me", "meLooks"], ["sp", "spouseLooks"]] as const) { const w = written(a, q); for (const k of ["height", "weight", "licence"]) put("injunction", `${who}.${k}`, w[k], q); }
  return out;
}
