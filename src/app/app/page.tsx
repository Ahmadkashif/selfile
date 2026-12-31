import type { Metadata } from "next";
import Link from "next/link";
import { NewJob } from "@/client/new-job";
import { clock } from "@/client/when";
import { formsOf, type Job, viewOf } from "@/product/jobs";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Jobs" };
export default async function Page() {
  const ws = await pageWorkspace(), jobs = ws.data.list<Job>("job", { order: "updated_at", desc: true }), forms = formsOf(ws.id), missing = forms.filter((f) => !f.have).length;
  const row = (j: Job) => { const v = viewOf(ws.id, j), left = v.counts.asked - v.counts.answered, unread = v.findings.filter((f) => f.kind !== "open" && !f.seen).length, state = v.broken !== null ? "The record has been changed outside Selfile" : v.ready ? (v.practice ? "Ready, on practice forms" : "Ready to print") : left ? `${left} questions to answer` : v.counts.unknown ? `${v.counts.unknown} with "I don't know"` : unread ? `${unread} ${unread === 1 ? "note" : "notes"} to read` : v.findings.some((f) => f.kind === "open") ? "Something is still open" : "Waiting to be read back";
    return <li key={j.id}><Link href={`/app/jobs/${j.id}`}>{j.name}</Link><span className={v.ready ? "ok" : ""}>{state}</span><span className="bar" aria-hidden="true"><i style={{ width: `${(v.counts.answered / v.counts.asked) * 100}%` }} /></span><small className="soft">Last line {clock(j.updated_at)}</small></li>; };
  const open = jobs.filter((j) => !j.closed_at), closed = jobs.filter((j) => j.closed_at);
  return <><h1>Jobs</h1>
    {missing > 0 && <p className="notice">{missing === 6 ? "Selfile fills in the court's own blank forms, and your office adds them once." : `${missing} of the court's six blank forms ${missing === 1 ? "is" : "are"} not here yet.`} <Link href="/app/forms">Add the blank forms</Link></p>}
    <div className="jobs"><section aria-label="Open jobs">{open.length ? <ul className="job-list">{open.map(row)}</ul> : <p>No open jobs. Start one for a customer who wants a divorce, has no child under 18 with the other person, and lives in Maricopa County or whose spouse does.</p>}{closed.length > 0 && <details><summary>{closed.length} closed</summary><ul className="job-list">{closed.map(row)}</ul></details>}</section>
      <section className="new" aria-labelledby="new"><h2 id="new">New job</h2><NewJob /></section></div></>;
}
