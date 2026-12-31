"use client";
import { useState } from "react";
import { clock } from "@/client/when";
import { cite, short, sources } from "@/engine";
import type { Seen, View } from "@/product/jobs";
import type { Act, JobInfo } from "./board";

const groups = [["open", "Still open", "The papers stay a proof until these are settled."], ["form", "The court's papers say", "A line on the court's form or in its instructions is not met, or asks for something more."], ["read", "Read these together", "Two answers sit oddly side by side, or a space is empty. They may be right."], ["office", "For the office", "Things to do by hand."]] as const;
/** Says what is so. Never says which box to choose. */
export function Notes({ job, view, act, ask }: { job: JobInfo; view: View; act: Act; ask: (q: string) => void }) {
  const [error, setError] = useState(""), [busy, setBusy] = useState(""), run = async (id: string, body: object) => { setBusy(id); setError(""); try { await act(body); } catch (e) { setError((e as Error).message); } finally { setBusy(""); } };
  const support = view.entries.some((e) => e.kind === "answer" && (e.question === "support" || e.question === "askSupport")), agreed = view.answers.agreement && "picks" in view.answers.agreement && view.answers.agreement.picks[0] === "have";
  const note = (f: Seen) => <li key={f.id} className={f.seen ? "seen" : ""}><p>{f.says}</p>{f.quote && <blockquote>{f.quote.words.en} <small>({cite(f.quote.from)}. <a href={sources[f.quote.from].link} target="_blank" rel="noreferrer">Open it<span className="hidden"> (new tab)</span></a>)</small></blockquote>}
    <p className="row small">{f.id === "forms:missing" || f.id === "forms:stale" ? <a href="/app/forms">Go to blank forms</a> : f.q.map((q) => <button key={q} type="button" className="linklike" onClick={() => ask(q)}>{short[q]}</button>)}
      {f.seen ? <span className="soft">Read by {f.seen.by}, {clock(f.seen.at)}</span> : f.kind !== "open" && !job.closed && <button type="button" className="quiet" disabled={!!busy} onClick={() => run(f.id, { do: "seen", finding: f.id, says: f.says })}>I have read this<span className="hidden">: {f.says}</span></button>}</p></li>;
  return <div className="notes"><p className="lead">These notes say what is on the papers. They don&apos;t say which box to choose. Reading one adds a line to the record.</p><p role="alert">{error}</p>
    {(support || agreed) && <fieldset className="with"><legend>Papers you add yourself</legend>{([["worksheet", "The Spousal Maintenance Worksheet is with these papers", support], ["agreement", "A copy of the written agreement is with these papers", agreed]] as const).map(([k, n, on]) => on && <label key={k} className="tickline"><input type="checkbox" checked={view.with[k]} disabled={job.closed || !!busy} onChange={(e) => run(k, { do: e.target.checked ? "with" : "without", paper: k })} />{n}</label>)}</fieldset>}
    {!view.findings.length && <p className="notice">Nothing to read. Every question has an answer, and no note came up.</p>}
    {groups.map(([k, name, about]) => { const l = view.findings.filter((f) => f.kind === k); return l.length ? <section key={k} aria-labelledby={`g-${k}`}><h2 id={`g-${k}`}>{name}</h2><p className="soft">{about}</p><ul>{l.map(note)}</ul></section> : null; })}</div>;
}
