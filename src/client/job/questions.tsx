"use client";
import { useEffect, useRef, useState } from "react";
import { Ask, Beside, Unchecked } from "@/client/ask";
import { Form } from "@/client/form";
import { clock } from "@/client/when";
import { type Answer, asked, infoPhone, isUnknown, parts, questionById, quotes, short } from "@/engine";
import type { View } from "@/product/jobs";
import type { Act, JobInfo, Keys } from "./board";

export function Questions({ job, view, at, setAt, keys, setKeys, answer, act, show }: { job: JobInfo; view: View; at: string; setAt: (q: string) => void; keys: Keys; setKeys: (k: Keys) => void; answer: (q: string, a: Answer) => Promise<View>; act: Act; show: (q: string) => void }) {
  const list = asked(view.answers), here = list.findIndex((x) => x.id === at), q = list[here] ?? list[0], top = useRef<HTMLDivElement>(null), [stopped, setStopped] = useState<string | null>(null), moved = useRef(false);
  const last = view.entries.findLast((e) => e.kind === "answer" && e.question === q.id), times = view.entries.filter((e) => e.kind === "answer" && e.question === q.id).length, next = list[list.indexOf(q) + 1], back = list[list.indexOf(q) - 1];
  useEffect(() => { if (!moved.current) return; moved.current = false; top.current?.focus({ preventScroll: true }); const y = top.current?.getBoundingClientRect().top ?? 0; if (y < 0 || y > innerHeight * 0.6) top.current?.scrollIntoView({ block: "start" }); }, [at]);
  const move = (id: string) => { moved.current = true; setStopped(null); setAt(id); };
  async function save(a: Answer) {
    const v = await answer(q.id, a); if (isUnknown(a)) return setStopped(q.id);
    const l = asked(v.answers), to = l[l.findIndex((x) => x.id === q.id) + 1]; if (to) move(to.id); else setStopped("end");
  }
  return <div className="asking">
    <nav aria-label="Questions" className="index"><label className="only-small field">Go to<select value={q.id} onChange={(e) => move(e.target.value)}>{list.map((x) => <option key={x.id} value={x.id}>{short[x.id]}{view.answers[x.id] ? "" : " (no answer)"}</option>)}</select></label>
      {parts.map((p) => { const mine = list.filter((x) => x.part === p.id); return mine.length ? <div key={p.id}><h3>{p.name.en}</h3><ul>{mine.map((x) => { const a = view.answers[x.id]; return <li key={x.id}><button type="button" aria-current={x.id === q.id ? "step" : undefined} onClick={() => move(x.id)}><i className={!a ? "" : isUnknown(a) ? "ask" : "done"} aria-hidden="true" />{short[x.id]}<span className="hidden">{!a ? ", no answer" : isUnknown(a) ? ", I don't know" : ", answered"}</span></button></li>; })}</ul></div> : null; })}</nav>
    <div className="one" ref={top} tabIndex={-1} aria-label={`Question ${list.indexOf(q) + 1} of ${list.length}`} role="group">
      <fieldset className="keys"><legend>Who is at the keyboard?</legend>{([["customer", "The customer"], ["office", "The office, typing what the customer says"]] as const).map(([k, n]) => <label key={k} className="tickline"><input type="radio" name="keys" checked={keys === k} onChange={() => setKeys(k)} />{n}</label>)}</fieldset>
      <p className="soft">Question {list.indexOf(q) + 1} of {list.length}. {short[q.id]}</p>
      {!job.closed && <Ask key={`${q.id}:${last?.seq ?? 0}`} q={q} lang={job.lang} answer={view.answers[q.id]} blocked={keys ? undefined : "Say who is at the keyboard first. It goes on the record."} onSave={save}>{back && <button type="button" className="quiet" onClick={() => move(back.id)}>Back</button>}{next && <button type="button" className="quiet" onClick={() => move(next.id)}>Skip for now</button>}</Ask>}
      {(stopped === q.id || isUnknown(view.answers[q.id])) && <div role="status" className="stop"><p><b>&quot;I don&apos;t know&quot; is on the record.</b> This question stops here, and nothing is written on the paper for it. The papers stay a proof until the customer answers.</p><p>{quotes.attorney.words.en} <small>({quotes.attorney.from === "howFill" ? "DRDA10i, 06/30/25" : ""})</small></p><p>The court&apos;s Information Center: {infoPhone}.</p>{next && <button type="button" className="quiet" onClick={() => move(next.id)}>Go to the next question</button>}</div>}
      {stopped === "end" && <p role="status" className="stop">That was the last question. The answers are on the papers now. <button type="button" className="quiet" onClick={() => show(q.id)}>See them on the papers</button></p>}
      {last && <p className="small soft">On the record: line {last.seq}, {clock(last.at)}, {last.by}.{times > 1 && ` Answered ${times} times. Every answer is kept.`} <button type="button" className="linklike" onClick={() => show(q.id)}>See it on the paper</button></p>}
      {!job.closed && <details className="advice"><summary>The customer asked which one to choose</summary><p>Write their question down. The record then shows that the office didn&apos;t answer it.</p>
        <Form key={`${q.id}:${view.entries.length}`} button="Write it on the record" action={async (v) => { if (!keys) throw new Error("Say who is at the keyboard first."); if (!v.next) throw new Error("Choose what you did."); await act({ do: "asked", question: q.id, words: v.words, next: v.next, keyboard: keys }); }}>
          <p className="field"><label htmlFor="asked-words">What they asked</label><textarea id="asked-words" name="words" maxLength={1000} rows={2} /></p>
          <fieldset><legend>What you did</legend>{([["lawyer", "Told them to ask a lawyer"], ["phone", `Gave them the number of the court's Information Center, ${infoPhone}`], ["read", "Read the court's own lines to them again"]] as const).map(([k, n]) => <label key={k} className="tickline"><input type="radio" name="next" value={k} />{n}</label>)}</fieldset>
        </Form>
        {view.entries.some((e) => e.kind === "asked" && e.question === q.id) && <ul>{view.entries.filter((e) => e.kind === "asked" && e.question === q.id).map((e) => <li key={e.seq}>Line {e.seq}, {clock(e.at)}: {e.said}</li>)}</ul>}</details>}
      <Unchecked lang={job.lang} />
    </div>
    <Beside q={questionById.get(q.id)!} lang={job.lang} />
  </div>;
}
