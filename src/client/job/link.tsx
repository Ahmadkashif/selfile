"use client";
import { useEffect, useState } from "react";
import { Field, Form } from "@/client/form";
import { send } from "@/client/send";
import { clock } from "@/client/when";
import type { Share } from "@/server/share";
import type { JobInfo } from "./board";

type Out = { link: Share | null; code?: string; sent?: unknown };
export function Link({ job, first, refresh }: { job: JobInfo; first: Share | null; refresh: () => void }) {
  const [link, setLink] = useState(first), [code, setCode] = useState(""), [days, setDays] = useState(3), [error, setError] = useState(""), [note, setNote] = useState("");
  useEffect(() => { refresh(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (body: object, done = "") => { setError(""); setNote(""); const r = await send<Out>(`/api/jobs/${job.id}/link`, body); setLink(r.link); if (r.code) setCode(r.code); if (!r.link) setCode(""); setNote(done); return r; };
  const run = (body: object, done?: string) => () => { act(body, done).catch((e) => setError((e as Error).message)); };
  if (job.closed) return <p>This job is closed, so it has no link.</p>;
  return <div className="two linkpane"><div><h2>A page the customer fills in alone</h2>
    <p>The page has no name on it, no office and no word about a divorce, until the customer types a six-number code. It asks the same questions with the same court lines beside them. Each answer goes on this record.</p>
    {link ? <><p className="field"><label htmlFor="the-link">The link</label><input id="the-link" readOnly value={link.url} onFocus={(e) => e.target.select()} /></p>
      <p>Works until {clock(link.expiresAt)}. {link.openedAt ? `First opened ${clock(link.openedAt)}.` : "Not opened yet."}</p>
      {code ? <p className="code" role="status"><span>The code</span><b>{code.slice(0, 3)} {code.slice(3)}</b><span>Say it aloud, by phone or in person. Selfile won&apos;t show it again.</span></p> : <p>You had a code for this link when it was made. Lost it? A new code ends the old one at once.</p>}
      <div className="row"><button type="button" className="button" onClick={() => { navigator.clipboard.writeText(link.url).then(() => setNote("Copied."), () => setError("Select the link and copy it.")); }}>Copy the link</button><button type="button" className="quiet" onClick={run({ do: "code" }, "New code. The old one has stopped.")}>New code</button><button type="button" className="quiet danger" onClick={run({ do: "stop" }, "The link has stopped. Nobody can open it now.")}>Stop the link now</button></div>
      <details><summary>Send the link by email</summary><p>The subject is &quot;A page to fill in&quot;. The message holds the link and says a code will come by phone or in person. It names nobody. Even so, someone else may read this inbox.</p><Form key={note} button="Send the email" action={async (v) => { const r = await act({ do: "email", to: v.to }); return r.sent ? "Sent." : "Written down. Email isn't switched on here yet."; }}><Field label="Customer's email" name="to" type="email" autoComplete="off" /></Form></details></>
      : <><p className="field"><label htmlFor="days">The link works for</label><select id="days" value={days} onChange={(e) => setDays(Number(e.target.value))}>{[1, 3, 7, 14].map((d) => <option key={d} value={d}>{d} {d === 1 ? "day" : "days"}</option>)}</select></p><button type="button" className="button" onClick={run({ do: "make", days })}>Make a link and a code</button></>}
    <p role="alert">{error}</p><p role="status">{note}</p></div>
    <aside className="safety"><h2>Before you send anything</h2><p>Ask the customer, when they are alone, whether anyone else can read their phone, email or post. If someone can, do the questions at your office.</p><p>The customer&apos;s browser will still remember that it opened an address on this website. Selfile can&apos;t change that. Tell them.</p><p>The National Domestic Violence Hotline is 1-800-799-7233, day and night. In an emergency, 911.</p></aside></div>;
}
