import type { Metadata } from "next";
import { Do } from "@/client/account-forms";
import { UploadForms } from "@/client/forms";
import { clock } from "@/client/when";
import { cite, packetPage, quotes, sources } from "@/engine";
import { checkDays, formsOf } from "@/product/jobs";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Blank forms" };
export default async function Page() {
  const ws = await pageWorkspace(), forms = formsOf(ws.id), real = forms.some((f) => f.have && !f.practice), practice = forms.some((f) => f.practice), last = forms.filter((f) => f.checkedAt && !f.practice).map((f) => f.checkedAt!).sort()[0];
  return <><h1>Blank forms</h1><p className="lead">Selfile writes on the court&apos;s own PDFs. Save each one from the court&apos;s site, then add them here once. It knows each form by an exact match of the file. If the court has changed one, Selfile says so and writes nothing on it.</p>
    <div className="forms-page"><section aria-labelledby="six"><h2 id="six">The six papers</h2><ul className="form-list">{forms.map((f) => <li key={f.form}><i className={f.have && !f.practice ? "done" : f.practice ? "ask" : ""} aria-hidden="true" /><span><b>{f.name}</b><small>{f.practice ? "Practice form, not a court form" : f.have ? `Here. ${cite(f.form)}` : `Not here yet. We know ${cite(f.form)}`}</small></span><a href={sources[f.form].link} target="_blank" rel="noreferrer">Get it from the court<span className="hidden"> ({f.name}, new tab)</span></a></li>)}</ul>
      <p className="small soft">Save each form by itself. The court&apos;s &quot;Download Packet&quot; button gives one long file, and Selfile doesn&apos;t know that one. Don&apos;t open a form and save it again: that changes the file. The forms are also on <a href={packetPage} target="_blank" rel="noreferrer">the court&apos;s packet page</a>.</p></section>
      <section aria-labelledby="add" className="new"><h2 id="add">Add forms</h2><UploadForms />
        {real && <><h2>Still the newest?</h2><blockquote>{quotes.updates.words.en} <small>(The court&apos;s packet page)</small></blockquote><p>{last ? `Last checked ${clock(last)}.` : ""} Selfile asks again after {checkDays} days.</p><Do path="/api/court-forms/checked">I checked the court&apos;s site today</Do></>}
        {!real && !practice && <><h2>Just looking?</h2><p>Practice forms ask the same things in the same order. They are our own short drawings, marked on every page, and no court will take them.</p><Do path="/api/court-forms/practice">Use practice forms</Do></>}</section></div></>;
}
