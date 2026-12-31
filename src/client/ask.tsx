"use client";
import { type FormEvent, type ReactNode, useId, useState } from "react";
import { type Answer, cite, dontKnow, formDate, type Lang, optionsOf, type Question, type Row, sources, type Words } from "@/engine";

/** English first, because the court's papers are in English. Our own Spanish carries a star until a named reader has read it. */
export const Say = ({ w, lang }: { w: Words; lang: Lang }) => <span className="say"><span>{w.en}</span>{lang === "es" && w.es && <span lang="es" className="es">{w.es}{w.own && <span aria-label=" (español sin revisar)">*</span>}</span>}</span>;
export const Unchecked = ({ lang }: { lang: Lang }) => lang === "es" ? <p className="small soft">* Our own Spanish. No named reader has checked it yet. All other Spanish is the court&apos;s. <span lang="es">Nuestro propio español. Todavía nadie lo ha revisado.</span></p> : null;

/** The court's own lines, with the paper, its date and its address. */
export function Beside({ q, lang }: { q: Question; lang: Lang }) {
  if (!q.help.length) return <aside className="beside"><h3>The court&apos;s words</h3><p className="soft">The court&apos;s instructions have no line of their own for this question. The words come from the form, {cite(q.form)}. <a href={sources[q.form].link} target="_blank" rel="noreferrer">Open it</a></p></aside>;
  return <aside className="beside"><h3>The court&apos;s words</h3>{q.help.map((h) => <blockquote key={h.words.en} cite={sources[h.from].link}><p>{h.words.en}</p>{lang === "es" && h.words.es && <p lang="es" className="es">{h.words.es}</p>}
    <footer>{sources[h.from].number || sources[h.from].name.en}{sources[h.from].date && `, form date ${formDate(sources[h.from].date)}`}. <a href={sources[h.from].link} target="_blank" rel="noreferrer">Open it<span className="hidden"> ({cite(h.from)}, new tab)</span></a>{lang === "es" && sources[h.from].linkEs && <> <a href={sources[h.from].linkEs} target="_blank" rel="noreferrer" lang="es">En español</a></>}</footer></blockquote>)}</aside>;
}

type Draft = { unknown: boolean; nothing: boolean; picks: string[]; fields: Record<string, string>; rows: Row[] };
const line = (): Row => ({ what: "", who: "", value: "" });
/** Nothing is chosen until the customer has chosen it. */
export function draftOf(q: Question, a?: Answer): Draft {
  const d: Draft = { unknown: false, nothing: false, picks: [], fields: {}, rows: q.kind === "list" ? [line()] : [] };
  if (!a) return d;
  if ("unknown" in a) return { ...d, unknown: true };
  if ("picks" in a) return { ...d, picks: a.picks };
  if ("fields" in a) return { ...d, fields: a.fields };
  return a.rows.length ? { ...d, rows: a.rows } : { ...d, nothing: true };
}
const answerOf = (q: Question, d: Draft): Answer => {
  if (d.unknown) return { unknown: true };
  if (q.kind === "fields") return { fields: d.fields };
  if (q.kind === "list") { if (d.nothing) return { rows: [] }; const rows = d.rows.filter((r) => Object.values(r).some((v) => v)); if (!rows.length) throw new Error("Write at least one line, or choose \"Nothing to list\"."); return { rows }; }
  if (!d.picks.length) throw new Error("Nothing is chosen yet.");
  return { picks: d.picks };
};
const ui = { save: { en: "Save and go on", es: "Guardar y seguir", own: true }, nothing: { en: "Nothing to list", es: "Nada que anotar", own: true }, again: { en: "Saved. We don't show it again on this page. Write it again only to change it.", es: "Guardado. No se muestra otra vez en esta página. Escríbalo de nuevo solo para cambiarlo.", own: true } } satisfies Record<string, Words>;

export function Ask({ q, lang, answer, hidden, blocked, onSave, children }: { q: Question; lang: Lang; answer?: Answer; hidden?: boolean; blocked?: string; onSave: (a: Answer) => Promise<void>; children?: ReactNode }) {
  const [d, set] = useState(() => draftOf(q, answer)), [busy, setBusy] = useState(false), [error, setError] = useState(""), id = useId();
  const change = (x: Partial<Draft>) => { setError(""); set({ ...d, unknown: false, nothing: false, ...x }); };
  async function submit(e: FormEvent) {
    e.preventDefault(); if (busy) return; if (blocked) return setError(blocked);
    setBusy(true); setError(""); try { await onSave(answerOf(q, d)); } catch (x) { setError((x as Error).message); } finally { setBusy(false); }
  }
  const options = optionsOf(q), type = q.kind === "many" ? "checkbox" : "radio";
  const pick = (o: string, on: boolean) => { if (q.kind !== "many") return change({ picks: [o] }); const none = q.none.id; change({ picks: !on ? d.picks.filter((x) => x !== o) : o === none ? [o] : [...d.picks.filter((x) => x !== none), o] }); };
  return <form className="ask" onSubmit={submit} noValidate>
    <fieldset aria-describedby={`${id}-e`}><legend><Say w={q.ask} lang={lang} /></legend>
      {hidden && <p className="small soft"><Say w={ui.again} lang={lang} /></p>}
      {q.kind === "fields" && <div className="blanks">{q.fields.map((f) => <p key={f.id} className="field"><label htmlFor={`${id}-${f.id}`}><Say w={f.words} lang={lang} /></label>
        {f.kind === "long" ? <textarea id={`${id}-${f.id}`} maxLength={f.max} value={d.fields[f.id] ?? ""} onChange={(e) => change({ fields: { ...d.fields, [f.id]: e.target.value } })} />
          : <input id={`${id}-${f.id}`} type={f.kind === "date" ? "date" : "text"} inputMode={f.kind === "money" ? "decimal" : f.kind === "number" ? "numeric" : undefined} autoComplete="off" maxLength={f.kind === "date" ? undefined : f.max} value={d.fields[f.id] ?? ""} onChange={(e) => change({ fields: { ...d.fields, [f.id]: e.target.value } })} />}</p>)}</div>}
      {q.kind === "list" && !d.nothing && !d.unknown && <Rows q={q} lang={lang} rows={d.rows} set={(rows) => change({ rows })} />}
      <ul className="choices">
        {options.map((o) => <li key={o.id}><label><input type={type} name={`${id}-c`} checked={!d.unknown && d.picks.includes(o.id)} onChange={(e) => pick(o.id, e.target.checked)} /><Say w={o.words} lang={lang} /></label></li>)}
        {q.kind === "list" && <li><label><input type="checkbox" checked={d.nothing} onChange={(e) => change({ nothing: e.target.checked })} /><Say w={ui.nothing} lang={lang} /></label></li>}
        <li><label><input type={options.length ? type : "checkbox"} name={`${id}-c`} checked={d.unknown} onChange={(e) => change({ unknown: e.target.checked, picks: [] })} /><Say w={dontKnow} lang={lang} /></label></li>
      </ul>
    </fieldset>
    <p role="alert" id={`${id}-e`}>{error}</p>
    <div className="row"><button type="submit" className="button" disabled={busy}><Say w={ui.save} lang={lang} /></button>{children}</div>
  </form>;
}

const names = { plain: ["Item", "Value"], debt: ["Debt", "Amount owed"], land: ["Address of the real estate", "Value"], car: ["Make", "Value"] } as const;
function Rows({ q, lang, rows, set }: { q: Question & { kind: "list" }; lang: Lang; rows: Row[]; set: (r: Row[]) => void }) {
  const id = useId(), put = (i: number, x: Partial<Row>) => set(rows.map((r, n) => (n === i ? { ...r, ...x } : r))), [what, value] = names[q.list];
  const cell = (i: number, k: "what" | "value" | "year" | "model" | "vin" | "lien" | "legal", label: string, max: number, cls = "") => <p className={`field ${cls}`}><label htmlFor={`${id}-${i}-${k}`}>{label}</label><input id={`${id}-${i}-${k}`} type="text" inputMode={k === "value" ? "decimal" : undefined} autoComplete="off" maxLength={max} value={rows[i][k] ?? ""} onChange={(e) => put(i, { [k]: e.target.value })} /></p>;
  const tick = (r: Row, p: "a" | "b", on: boolean): Row["who"] => { const a = p === "a" ? on : r.who === "a" || r.who === "both", b = p === "b" ? on : r.who === "b" || r.who === "both"; return a && b ? "both" : a ? "a" : b ? "b" : ""; };
  return <div className="rows"><ol>{rows.map((r, i) => <li key={i}>
    <div className="cells">{q.list === "car" && cell(i, "year", "Year", 4, "tight")}{cell(i, "what", what, 90, "wide")}{q.list === "car" && cell(i, "model", "Model", 40)}{q.list === "car" && cell(i, "vin", "VIN", 20)}{q.list === "car" && cell(i, "lien", "Lien holder", 40)}{q.list === "land" && cell(i, "legal", "Legal description", 300, "wide")}{cell(i, "value", `${value}, $`, 20, "tight")}</div>
    <div className="row"><span role="group" aria-label={`Line ${i + 1}: who`} className="row">{(["a", "b"] as const).map((p) => <label key={p} className="tickline"><input type="checkbox" checked={r.who === p || r.who === "both"} onChange={(e) => put(i, { who: tick(r, p, e.target.checked) })} /><Say w={p === "a" ? { en: "Party A", es: "Parte A" } : { en: "Party B", es: "Parte B" }} lang={lang} /></label>)}</span>
      {rows.length > 1 && <button type="button" className="linklike" onClick={() => set(rows.filter((_, n) => n !== i))}>Remove line {i + 1}</button>}</div>
  </li>)}</ol><button type="button" className="quiet" onClick={() => set([...rows, line()])} disabled={rows.length >= 40}>Add a line</button> <small className="soft">The form has {q.lines} lines for this.</small></div>;
}
