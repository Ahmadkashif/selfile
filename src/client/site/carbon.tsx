"use client";
import { useState } from "react";
import { clock } from "@/client/when";
import { type Answer, type Answers, asked, check, dontKnow, isUnknown, optionsOf, type Question, questionById, said, short } from "@/engine";

const shownHere = ["ninety", "support", "askSupport"];
type Line = { n: number; at: string; q: string; said: string };
/** A few boxes of the practice petition and the copy under them. The same engine fills the real papers. */
export function Carbon({ start, before }: { start: Answers; before: Line[] }) {
  const [a, setA] = useState<Answers>({}), [lines, setLines] = useState(before), [last, setLast] = useState(0);
  const all = { ...start, ...a }, on = asked(all), notes = check(all, { worksheet: true, agreement: true, forms: {}, today: "2027-01-01" }).filter((f) => f.kind !== "open" && f.q.some((q) => shownHere.includes(q)));
  const put = (q: Question, x: Answer) => { const n = lines[0].n + 1; setA({ ...a, [q.id]: x }); setLines([{ n, at: new Date().toISOString(), q: q.id, said: said(q, x) }, ...lines]); setLast(n); };
  const touch = (q: Question, o: string, ticked: boolean) => { const now = a[q.id], had = now && "picks" in now ? now.picks : []; if (q.kind !== "many") return put(q, { picks: [o] }); const next = !ticked ? had.filter((x) => x !== o) : o === "none" ? [o] : [...had.filter((x) => x !== "none"), o]; put(q, { picks: next }); };
  return <div className="carbon"><div className="top-copy" role="group" aria-label="Part of a practice petition"><p className="practice">Practice form, not a court form</p><p className="filer">Party A: <span className="typed">Marisol J. Tavener</span></p>
      {on.filter((q) => shownHere.includes(q.id)).map((q) => { const x = a[q.id], has = (o: string) => !!x && "picks" in x && x.picks.includes(o); return <fieldset key={q.id}><legend>{short[q.id]}</legend><p>{q.ask.en}</p>{optionsOf(q).map((o) => <label key={o.id}><input type={q.kind === "many" ? "checkbox" : "radio"} name={`c-${q.id}`} checked={has(o.id)} onChange={(e) => touch(q, o.id, e.target.checked)} />{o.words.en}</label>)}<label><input type={q.kind === "many" ? "checkbox" : "radio"} name={`c-${q.id}`} checked={!!x && isUnknown(x)} onChange={() => put(q, { unknown: true })} />{dontKnow.en}</label></fieldset>; })}</div>
    <div className="pink-copy"><h2>The copy that stays in your file</h2><ol aria-live="polite">{lines.slice(0, 7).map((l, i) => { const old = lines.slice(0, i).some((x) => x.q === l.q); return <li key={l.n} className={`${old ? "old" : ""} ${l.n === last ? "new-line" : ""}`}><span className="no">{l.n}</span><div><b>{short[l.q]}</b><time dateTime={l.at}>{clock(l.at)}</time><span className="said">{l.said}</span>{old && <small>Changed later. This line stays.</small>}</div></li>; })}</ol>
      {notes.length > 0 && <div className="noticed" role="status"><b>To read with the customer</b>{notes.map((f) => <p key={f.id}>{f.says}</p>)}</div>}</div></div>;
}
