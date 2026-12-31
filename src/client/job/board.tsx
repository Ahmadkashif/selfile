"use client";
import { useState } from "react";
import { Do } from "@/client/account-forms";
import { send } from "@/client/send";
import { type Answer, asked, type Lang } from "@/engine";
import type { View } from "@/product/jobs";
import type { Share } from "@/server/share";
import { Link as CustomerLink } from "./link";
import { Notes } from "./notes";
import { Papers } from "./papers";
import { Print } from "./print";
import { Questions } from "./questions";
import { type Tab, tabs } from "./tabs";

export type JobInfo = { id: string; name: string; lang: Lang; closed: boolean };
export type Keys = "" | "customer" | "office";
export type Act = (body: object) => Promise<View>;
export function Board({ job, first, link, owner, tab: start }: { job: JobInfo; first: View; link: Share | null; owner: boolean; tab: Tab }) {
  const [view, setView] = useState(first), [tab, setTab] = useState<Tab>(start), [keys, setKeys] = useState<Keys>(""), list = asked(view.answers);
  const [at, setAt] = useState(() => list.find((q) => !view.answers[q.id])?.id ?? list[0].id), [spot, setSpot] = useState<string | null>(null);
  const go = (t: Tab, q?: string) => { setTab(t); if (q) (t === "questions" ? setAt : setSpot)(q); history.replaceState(null, "", `?tab=${t}`); };
  const act: Act = async (body) => { const { view: v } = await send<{ view: View }>(`/api/jobs/${job.id}/entries`, body); setView(v); return v; };
  const answer = (question: string, a: Answer) => act({ do: "answer", question, answer: a, keyboard: keys });
  const unread = view.findings.filter((f) => f.kind !== "open" && !f.seen).length, left = view.counts.asked - view.counts.answered;
  const count: Partial<Record<Tab, number>> = { questions: left, notes: unread };
  return <div className="board">
    <header className="job-head"><div><h1>{job.name}</h1><p className="soft">{view.counts.answered} of {view.counts.asked} questions answered{view.counts.unknown ? `, ${view.counts.unknown} with "I don't know"` : ""}. {view.entries.length} {view.entries.length === 1 ? "line" : "lines"} in the record.</p></div>
      <p className={`stamp ${view.ready ? "yes" : ""}`}>{job.closed ? "Closed" : view.ready ? (view.practice ? "Ready, on practice forms" : "Ready to print for filing") : "Proof only"}</p></header>
    {view.broken !== null && <p role="alert" className="notice bad">Line {view.broken} of this record is not as it was written. Someone changed the saved data outside Selfile. Don&apos;t rely on it, and don&apos;t print from it.</p>}
    {job.closed && <p className="notice">This job is closed. You can read and print it. <Do path={`/api/jobs/${job.id}`} method="PATCH" body={{ closed: false }}>Open it again</Do></p>}
    {view.answers.children && "picks" in view.answers.children && view.answers.children.picks[0] === "leave" && <p className="notice bad">The customer said there is a child under 18 in common. The court has other papers for that, and Selfile doesn&apos;t have them. These papers stay a proof.</p>}
    <div role="tablist" aria-label="This job" className="tabs" onKeyDown={(e) => { const i = tabs.findIndex(([t]) => t === tab), n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : -9; if (n === -9) return; const [t] = tabs[(n + tabs.length) % tabs.length]; go(t); document.getElementById(`tab-${t}`)?.focus(); }}>
      {tabs.map(([t, name]) => <button key={t} id={`tab-${t}`} role="tab" type="button" aria-selected={tab === t} aria-controls="pane" tabIndex={tab === t ? 0 : -1} onClick={() => go(t)}>{name}{!!count[t] && <span className="count"> {count[t]}</span>}</button>)}</div>
    <section id="pane" role="tabpanel" aria-labelledby={`tab-${tab}`} className={`pane ${tab}`}>
      {tab === "questions" && <Questions job={job} view={view} at={at} setAt={setAt} keys={keys} setKeys={setKeys} answer={answer} act={act} show={(q) => go("papers", q)} />}
      {tab === "papers" && <Papers job={job} view={view} spot={spot} setSpot={setSpot} ask={(q) => go("questions", q)} />}
      {tab === "notes" && <Notes job={job} view={view} act={act} ask={(q) => go("questions", q)} />}
      {tab === "link" && <CustomerLink job={job} first={link} refresh={async () => setView((await (await fetch(`/api/jobs/${job.id}`)).json()).view)} />}
      {tab === "print" && <Print job={job} view={view} act={act} go={go} owner={owner} />}
    </section>
  </div>;
}
