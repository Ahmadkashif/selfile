"use client";
import { useState } from "react";
import { Say } from "@/client/ask";
import { Do } from "@/client/account-forms";
import { Form, Field } from "@/client/form";
import { clock } from "@/client/when";
import { asked, counters, parts, quotes, said, short } from "@/engine";
import type { View } from "@/product/jobs";
import type { Act, JobInfo } from "./board";
import type { Tab } from "./tabs";

export function Print({ job, view, act, go, owner }: { job: JobInfo; view: View; act: Act; go: (t: Tab, q?: string) => void; owner: boolean }) {
  const [keys, setKeys] = useState(""), open = view.findings.filter((f) => f.kind === "open"), unread = view.findings.filter((f) => f.kind !== "open" && !f.seen), list = asked(view.answers), url = `/api/jobs/${job.id}/print?what=`, full = view.forms.every((f) => f.have);
  const steps: [boolean, string, Tab][] = [[!open.length, open.length ? `${open.length} still open` : "Every question has an answer", "notes"], [!unread.length, unread.length ? `${unread.length} ${unread.length === 1 ? "note" : "notes"} the office hasn't read` : "Every note has been read", "notes"], [!!view.readback, view.readback ? `Read back by ${view.readback.by}, ${clock(view.readback.at)}` : "The customer hasn't read it back since the last answer", "print"]];
  return <div className="finish"><section><h2>What is left</h2><ul className="steps">{steps.map(([ok, s, t]) => <li key={s} className={ok ? "ok" : ""}><i aria-hidden="true" />{s}{!ok && t !== "print" && <> <button type="button" className="linklike" onClick={() => go(t)}>Open the notes</button></>}</li>)}</ul>
      {view.practice && <p className="notice">You are using practice forms. They are not court forms, and no court will take them. <a href="/app/forms">Add the court&apos;s forms</a></p>}
      <h2>The papers</h2><p>{view.ready ? "Ready." : "Every page says \"Not ready to file\" until the three things above are done."}</p>
      {full ? <ul className="downloads">{([["set1", "Set 1, for the Clerk", "All the papers, with the cover sheet on top."], ["set2", "Set 2, for the other person", "The same papers without the cover sheet."], ["set3", "Set 3, for the customer", "The same papers without the cover sheet."], ["filing", "Filing sheet", "What to sign where, the counters, and the court's own steps."], ["record", "Record of answers", "Every line, for your file and for the customer to sign."]] as const).map(([k, n, about]) => <li key={k}><a href={url + k} download>{n}</a><span>{about}</span></li>)}</ul>
        : <><p>Add the court&apos;s blank forms first. The record can be printed without them.</p><ul className="downloads"><li><a href={`${url}record`} download>Record of answers</a><span>Every line, for your file.</span></li></ul></>}
      <details><summary>Where to file</summary><ul>{counters.map(([n, a]) => <li key={n}><b>{n}</b>, {a}</li>)}</ul><p>{quotes.sign.words.en} <small>(DRDA10i, 06/30/25)</small></p></details>
      {!job.closed && <details><summary>Close or delete this job</summary><p>Closing stops the customer&apos;s link at once. You can still read and print the job, and open it again.</p><Do path={`/api/jobs/${job.id}`} method="PATCH" body={{ closed: true }}>Close this job</Do>{owner && <><p>Deleting takes away the answers and the whole record. Print the record first if you must keep it.</p><Do path={`/api/jobs/${job.id}`} method="DELETE" confirm={`Delete ${job.name} and its whole record? This can't be undone.`} then="/app">Delete this job</Do></>}</details>}
    </section>
    <section className="readback"><h2>Read it back</h2><p>Read each line with the customer. Use the form&apos;s own words. If one is wrong, go back and answer it again.</p>
      {parts.map((p) => { const mine = list.filter((q) => q.part === p.id && view.answers[q.id]); return mine.length ? <div key={p.id}><h3>{p.name.en}</h3><dl>{mine.map((q) => <div key={q.id}><dt><Say w={q.ask} lang={job.lang} /></dt><dd>{said(q, view.answers[q.id])}{!job.closed && <> <button type="button" className="linklike small" onClick={() => go("questions", q.id)}>Change<span className="hidden"> {short[q.id]}</span></button></>}</dd></div>)}</dl></div> : null; })}
      {job.closed ? null : open.length ? <p className="notice">{open.length === 1 ? "One thing is still open." : `${open.length} things are still open.`} The customer reads it back when they are all settled. <button type="button" className="linklike" onClick={() => go("notes")}>See what is open</button></p>
        : <Form key={view.entries.length} className="sign" button="These are my answers" action={async (v) => { if (!keys) throw new Error("Say who is at the keyboard first."); await act({ do: "readback", name: v.name, keyboard: keys }); }}><p>&quot;I read these answers, or they were read to me. I chose each one myself.&quot;</p><Field label="Customer's name" name="name" maxLength={80} autoComplete="off" />
          <fieldset className="keys"><legend>Who is at the keyboard?</legend>{([["customer", "The customer"], ["office", "The office, for the customer"]] as const).map(([k, n]) => <label key={k} className="tickline"><input type="radio" name="keys2" checked={keys === k} onChange={() => setKeys(k)} />{n}</label>)}</fieldset></Form>}
    </section></div>;
}
