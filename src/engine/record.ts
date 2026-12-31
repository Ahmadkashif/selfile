import { sources } from "./court.ts";
import { sum, usDate } from "./fill.ts";
import { dontKnow, isUnknown, optionsOf, questionById } from "./questions.ts";
import type { Answer, Answers, Question, Row, Words } from "./types.ts";

export type Lang = "en" | "es";
/** The question as it stood on the screen. Kept with the answer, so a later change to our wording can't change the record. */
export type Shown = { lang: Lang; ask: Words; options: Words[]; beside: { paper: string; en: string; es?: string }[] };
export const shown = (q: Question, lang: Lang): Shown => ({
  lang, ask: q.ask, options: [...(q.kind === "fields" ? q.fields.map((f) => f.words) : optionsOf(q).map((o) => o.words)), dontKnow],
  beside: q.help.map((h) => ({ paper: `${sources[h.from].number || sources[h.from].name.en} ${sources[h.from].date}`.trim(), ...h.words })),
});
const party = { a: "Party A", b: "Party B", both: "both boxes", "": "no box" };
const rowSaid = (r: Row) => [[r.year, r.what, r.model].filter(Boolean).join(" ") || "no name", party[r.who], r.value ? `$${sum(r.value)}` : "no value", r.vin && `VIN ${r.vin}`, r.lien && `lien holder ${r.lien}`, r.legal && `legal description: ${r.legal}`].filter(Boolean).join(", ");
/** The answer in words, for the record and for reading back. */
export function said(q: Question, a: Answer | undefined): string {
  if (!a) return "Not answered";
  if (isUnknown(a)) return dontKnow.en;
  if ("picks" in a) return optionsOf(q).filter((o) => a.picks.includes(o.id)).map((o) => o.words.en).join(" + ") || "Not answered";
  if ("rows" in a) return a.rows.length ? a.rows.map(rowSaid).join("; ") : "Nothing to list";
  if (q.kind !== "fields") return "";
  return ("fields" in a ? q.fields.map((f) => { const v = a.fields[f.id]?.trim(); return `${f.words.en}: ${v ? (f.kind === "date" ? usDate(v) : f.kind === "money" ? `$${sum(v)}` : v) : "left empty"}`; }) : []).join("; ");
}

export type Kind = "answer" | "asked" | "seen" | "with" | "without" | "readback";
export type Entry = { seq: number; at: string; kind: Kind; keyboard: string; by: string; question: string | null; shown: Shown | null; answer: Answer | null; said: string; prev: string; hash: string };
/** The answers as they stand after every line of the record. */
export function answersIn(entries: Pick<Entry, "kind" | "question" | "answer">[]): Answers {
  const a: Answers = {};
  for (const e of entries) if (e.kind === "answer" && e.question && questionById.has(e.question) && e.answer) a[e.question] = e.answer;
  return a;
}
/** What each line's seal is made from: everything in it, and the seal of the line before. */
export const sealText = (e: Omit<Entry, "hash">) => JSON.stringify([e.prev, e.seq, e.at, e.kind, e.keyboard, e.by, e.question, e.shown, e.answer, e.said]);
