/**
 * Reads a finished set of papers the way a clerk would, box by box, and says what the customer must have answered.
 * It is written apart from the code that fills the papers in, and works the other way round.
 */
import type { Answers, FormId } from "../src/engine/types.ts";

type Sheet = Record<string, string | true>;
export type Papers = Record<FormId, Sheet>;
const plain = (d: string) => (d ? `${d.slice(6)}-${d.slice(0, 2)}-${d.slice(3, 5)}` : ""), digits = (v: string) => v.replaceAll(",", "");
/** Question, then each choice and the box that shows it: form, place. */
const boxes: Record<string, [string, FormId, string][]> = {
  lawyer: [["self", "petition", "head.self"], ["attorney", "petition", "head.attorney"]], covenant: [["tick", "petition", "covenant"]], broken: [["tick", "petition", "broken"]], conciliation: [["tick", "petition", "conciliation"]], venue: [["tick", "petition", "venue"]], ninety: [["me", "petition", "ninety.me"], ["spouse", "petition", "ninety.spouse"]],
  property: [["not", "petition", "property.not"], ["did", "petition", "property.did"]], debts: [["not", "petition", "debts.not"], ["did", "petition", "debts.did"]],
  separate: [["meNone", "petition", "separate.meNone"], ["spouseNone", "petition", "separate.spouseNone"], ["meSome", "petition", "separate.meSome"], ["spouseSome", "petition", "separate.spouseSome"]], separateDebts: [["none", "petition", "separateDebts.none"], ["meSome", "petition", "separateDebts.meSome"], ["spouseSome", "petition", "separateDebts.spouseSome"]],
  taxAfter: [["tick", "petition", "tax.after"]], taxBefore: [["joint", "petition", "tax.joint"], ["separate", "petition", "tax.separate"]], support: [["neither", "petition", "support.neither"], ["entitled", "petition", "support.entitled"]], supportWho: [["a", "petition", "support.a"], ["b", "petition", "support.b"]],
  supportWhy: [["property", "petition", "support.property"], ["earning", "petition", "support.earning"], ["child", "petition", "support.child"], ["gave", "petition", "support.gave"], ["long", "petition", "support.long"]],
  pregnancy: [["aNot", "petition", "preg.aNot"], ["bNot", "petition", "preg.bNot"], ["aIs", "petition", "preg.aIs"], ["bIs", "petition", "preg.bIs"]], parents: [["both", "petition", "preg.both"], ["aNot", "petition", "preg.pA"], ["bNot", "petition", "preg.pB"]], agreement: [["have", "petition", "agree.have"], ["not", "petition", "agree.not"]],
  askDissolve: [["tick", "petition", "ask.dissolve"]], askSupport: [["tick", "petition", "ask.support"]], askSupportWho: [["a", "petition", "ask.support.a"], ["b", "petition", "ask.support.b"]], askProperty: [["tick", "petition", "ask.property"]], askDebts: [["tick", "petition", "ask.debts"]], askSeparate: [["tick", "petition", "ask.separate"]],
  caseType: [["divorce", "cover", "type.divorce"], ["annulment", "cover", "type.annulment"], ["other", "cover", "type.other"], ["separation", "cover", "type.separation"], ["protection", "cover", "type.protection"]], interpreter: [["no", "cover", "interpreter.no"], ["yes", "cover", "interpreter.yes"]],
  coverMe: [["male", "cover", "me.male"], ["female", "cover", "me.female"]], coverSpouse: [["male", "cover", "sp.male"], ["female", "cover", "sp.female"]], coverMeTexts: [["yes", "cover", "me.texts.yes"], ["no", "cover", "me.texts.no"]], coverSpouseTexts: [["yes", "cover", "sp.texts.yes"], ["no", "cover", "sp.texts.no"]],
};
const spaces: Record<string, [string, FormId, string, ((v: string) => string)?][]> = {
  names: [["me", "petition", "a"], ["spouse", "petition", "b"]], contact: [["street", "cover", "me.street"], ["city", "cover", "me.city"], ["phone", "cover", "me.phone"]], email: [["email", "petition", "head.email"]], marriage: [["date", "petition", "marriage.date", plain], ["place", "petition", "marriage.place"]], baby: [["date", "petition", "preg.due", plain]],
  askNameWords: ["first", "middle", "last", "first2", "middle2", "last2"].map((k) => [k, "petition", `name.${k}`]), askSupportSum: [["amount", "petition", "ask.support.amount", digits], ["months", "petition", "ask.support.months"]], apart: [["date", "petition", "ask.apart", plain]], language: [["language", "cover", "language"]],
  coverMeWork: ["name", "street", "city", "phone", "fax"].map((k) => [k, "cover", `me.work.${k}`]), coverSpouseWork: ["name", "street", "city", "phone", "fax"].map((k) => [k, "cover", `sp.work.${k}`]), coverSpouseContact: ["street", "city", "phone", "email"].map((k) => [k, "cover", `sp.${k}`]),
  meLooks: ["height", "weight", "licence"].map((k) => [k, "injunction", `me.${k}`]), spouseLooks: ["height", "weight", "licence"].map((k) => [k, "injunction", `sp.${k}`]),
};
const tables: Record<string, [string, number]> = { realestate: ["land", 2], furniture: ["furniture", 6], furnishings: ["furnishings", 5], others: ["others", 4], pensions: ["pensions", 3], vehicles: ["vehicles", 2], separateList: ["sep", 3], debtList: ["debt", 5], separateDebtList: ["sepdebt", 3] };
const span = (v: string) => ({ years: /(\d+) year/.exec(v)?.[1] ?? "0", months: /(\d+) month/.exec(v)?.[1] ?? "0" });

/** What each question's answer looks like on the papers. Choices that leave boxes empty read as nothing chosen. */
export function readBack(p: Papers): Record<string, unknown> {
  const at = (f: FormId, s: string) => String(p[f][s] === true ? "ticked" : p[f][s] ?? ""), out: Record<string, unknown> = {};
  for (const [q, l] of Object.entries(boxes)) out[q] = l.filter(([, f, s]) => p[f][s] === true).map(([id]) => id).sort();
  for (const [q, l] of Object.entries(spaces)) out[q] = Object.fromEntries(l.map(([k, f, s, fix]) => [k, (fix ?? String)(at(f, s))]));
  for (const [q, who] of [["me", "me"], ["spouse", "sp"]]) out[q] = { born: plain(at("petition", `${who}.born`)), job: at("petition", `${who}.job`), ...span(at("petition", `${who}.lived`)), ...(who === "sp" ? { address: at("petition", "sp.address") } : {}) };
  for (const [q, [name, n]] of Object.entries(tables)) out[q] = Array.from({ length: n }, (_, i) => `${name}.${i + 1}`).filter((s) => at("petition", `${s}.what`)).map((s) => ({ what: at("petition", `${s}.what`), who: (at("petition", `${s}.a`) ? "a" : "") + (at("petition", `${s}.b`) ? "b" : ""), value: digits(at("petition", `${s}.value`)), ...(name === "vehicles" ? Object.fromEntries(["year", "model", "vin", "lien"].map((k) => [k, at("petition", `${s}.${k}`)])) : {}), ...(name === "land" ? { legal: [1, 2, 3].map((k) => at("petition", `${s}.legal.${k}`)).filter(Boolean).join(" ") } : {}) }));
  out.address = [at("petition", "head.street") === "protected" ? "protected" : "write"]; out.askName = Object.values(out.askNameWords as object).some(Boolean) ? ["tick"] : []; out.askOther = at("petition", "ask.other.1") ? ["tick"] : []; out.askOtherWords = { words: [1, 2, 3, 4].map((k) => at("petition", `ask.other.${k}`)).filter(Boolean).join(" ") };
  return out;
}
/** The customer's own answers put in the same shape, so the two can be laid side by side. */
export function given(a: Answers, q: string): unknown {
  const x = a[q]; if (!x || "unknown" in x) return null;
  if ("picks" in x) return x.picks.filter((i) => i !== "leave" && !(q === "ninety" && i === "none")).sort();
  if ("rows" in x) return x.rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, k === "who" && v === "both" ? "ab" : v])));
  return x.fields;
}
