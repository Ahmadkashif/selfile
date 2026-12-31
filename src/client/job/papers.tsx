"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { clock } from "@/client/when";
import { type Entry, type FormId, formIds, cite, questionById, short, sources } from "@/engine";
import type { View } from "@/product/jobs";
import type { JobInfo } from "./board";
import { Paper } from "./viewer";

const tabName: Record<FormId, string> = { cover: "Cover sheet", summons: "Summons", injunction: "Injunction", petition: "Petition", health: "Health insurance", creditors: "Creditors" };
const who: Record<string, string> = { customer: "Customer", office: "Office, for the customer", link: "Customer, from their link" };
/** The paper on the left, the copy that remembers on the right. Touch either one. */
export function Papers({ job, view, spot, setSpot, ask }: { job: JobInfo; view: View; spot: string | null; setSpot: (q: string | null) => void; ask: (q: string) => void }) {
  const [form, setForm] = useState<FormId>(() => (spot && questionById.get(spot)?.form) || "petition"), have = view.forms.find((f) => f.form === form), record = useRef<HTMLDivElement>(null);
  const line = useMemo(() => view.entries.findLast((e) => e.kind === "answer" && e.question === spot), [view.entries, spot]);
  const [taps, setTaps] = useState(0), chosen = useRef(false), choose = (q: string) => { chosen.current = true; setSpot(q); setTaps((n) => n + 1); };
  // The line opens first and the list moves after, so all of it can be seen.
  useEffect(() => { const el = document.getElementById(`line-${line?.seq}`); if (!chosen.current || !el || !record.current) return; chosen.current = false; if (!matchMedia("(min-width: 60rem)").matches) { el.scrollIntoView({ block: "start" }); return; } record.current.scrollTo({ top: el.offsetTop - 12, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [line, taps]);
  const open = (e: Entry) => { if (!e.question || !questionById.has(e.question)) return; setSpot(e.question); };
  /** On a phone the paper is above the record, so a line has its own way back to it. */
  const toPaper = (q: string) => { const on = questionById.get(q)!.form; if (on !== form) return setForm(on); document.querySelector<HTMLElement>(`.sheet [data-q="${q}"]`)?.scrollIntoView({ block: "center" }); };
  return <div className="twin">
    <div className="sheet-side"><div className="pick-form" role="group" aria-label="Which paper">{formIds.map((f) => <button key={f} type="button" className="quiet" aria-pressed={form === f} onClick={() => setForm(f)}>{tabName[f]}</button>)}</div>
      {have?.have ? <><p className="small soft">{have.practice ? "A practice form, not a court form." : `${cite(form)}, the blank your office uploaded.`} Touch anything written on it.</p><Paper key={form} job={job.id} form={form} stamp={`${view.entries.length}:${view.ready}`} spot={spot} name={sources[form].name.en} choose={choose} /></>
        : <p className="notice">The blank {sources[form].name.en} is not here yet. <a href="/app/forms">Add the court&apos;s blank forms</a></p>}</div>
    <div className="copy-side"><h2>The record</h2><p className="small">Times are Arizona time. A changed answer adds a line. Nothing is taken out.</p>
      {spot && !line && <p className="slip">{short[spot]} has no answer yet. <button type="button" className="linklike" onClick={() => ask(spot)}>Go to the question</button></p>}
      <div className="lines" ref={record} tabIndex={0} role="region" aria-label="Lines of the record">
        {!view.entries.length && <p>Nothing yet. The first answer makes the first line.</p>}
        <ol>{view.entries.map((e) => { const on = e.seq === line?.seq, old = e.kind === "answer" && view.entries.some((x) => x.kind === "answer" && x.question === e.question && x.seq > e.seq); return <li key={e.seq} id={`line-${e.seq}`} className={`${on ? "on" : ""} ${old ? "old" : ""}`}>
          <button type="button" onClick={() => open(e)} aria-expanded={on} disabled={!e.question || !questionById.has(e.question)}><span className="no">{e.seq}</span><span><b>{e.kind === "answer" ? short[e.question!] : e.kind === "asked" ? `Asked for advice${e.question ? `: ${short[e.question]}` : ""}` : e.kind === "seen" ? "Office read a note" : e.kind === "readback" ? "Read back" : "Papers"}</b><time dateTime={e.at}>{clock(e.at)}</time><span className="said">{e.said}</span>{old && <small>Changed later. This line stays.</small>}</span></button>
          {on && e.shown && <div className="shown"><p>{e.shown.ask.en}</p><ul>{e.shown.options.map((o) => <li key={o.en} className={e.said === o.en || (e.answer && "picks" in e.answer && e.said.split(" + ").includes(o.en)) ? "chosen" : ""}>{o.en}</li>)}</ul>
            <p className="small">At the keyboard: {who[e.keyboard]} ({e.by}).{e.shown.beside.length > 0 && ` Beside it: ${[...new Set(e.shown.beside.map((b) => b.paper))].join(", ")}.`}</p><p className="row">{!job.closed && <button type="button" className="linklike" onClick={() => ask(e.question!)}>Go to the question</button>}<button type="button" className={`linklike ${questionById.get(e.question!)?.form === form ? "stacked" : ""}`} onClick={() => toPaper(e.question!)}>See it on the paper</button></p></div>}
        </li>; })}</ol></div></div>
  </div>;
}
