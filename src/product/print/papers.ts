/** The papers we make ourselves: the printed record, the filing sheet, and the three sets. */
import { PDFDocument } from "pdf-lib";
import { cite, counters, formIds, formDate, infoPhone, quotes, sources, type Entry, type FormId, type Quote } from "../../engine/index.ts";
import type { Job, View } from "../jobs.ts";
import { Paper, red, soft } from "./paper.ts";

export const when = (iso: string) => new Date(iso).toLocaleString("en-US", { timeZone: "America/Phoenix", year: "numeric", month: "2-digit", day: "2-digit", hour: "numeric", minute: "2-digit" });
export const keyboard: Record<Entry["keyboard"], string> = { customer: "The customer, at the office's screen", office: "The office, typing what the customer said", link: "The customer, from their own link" };
export const kinds: Record<Entry["kind"], string> = { answer: "Customer's answer", asked: "The customer asked us", seen: "Office read a note", with: "Paper added", without: "Paper taken out", readback: "Read back" };
const quote = (p: Paper, q: Quote) => p.write(`"${q.words.en}" (${cite(q.from)})`, { size: 9.5, color: soft, x: 72, gap: 6 });

export async function recordPaper(job: Job, view: View, office: string): Promise<Uint8Array> {
  const p = await Paper.start(`${job.name}. Record of answers. Times are Arizona time.`, { title: `Record of answers, ${job.name}` });
  p.title("Record of answers", `${job.name}. Prepared at ${office}. Printed ${when(new Date().toISOString())}.`);
  p.write(view.broken ? `Line ${view.broken} is not as it was written. Do not rely on this record.` : `${view.entries.length} lines. Each line is sealed to the one before it, and every seal fits.`, view.broken ? { color: red, bold: true } : {});
  p.write("Each line shows the question and the choices as the customer saw them. A changed answer adds a line. Nothing is taken out.", { color: soft, gap: 8 });
  for (const e of view.entries) {
    p.need(90); p.head(`${e.seq}. ${kinds[e.kind]}, ${when(e.at)}`);
    if (e.shown) {
      p.write(e.shown.ask.en, { bold: true, gap: 2 }); if (e.shown.lang === "es" && e.shown.ask.es) p.write(`${e.shown.ask.es}${e.shown.ask.own ? " (Spanish not checked)" : ""}`, { color: soft, gap: 2 });
      p.write(`${e.kind === "answer" ? "Shown to the customer" : "On the screen"}: ${e.shown.options.map((o) => o.en).join(" / ")}`, { size: 9, color: soft, x: 72, gap: 4 });
      if (e.shown.beside.length) p.write(`Beside it, from the court: ${e.shown.beside.map((b) => b.paper).filter((x, i, l) => l.indexOf(x) === i).join("; ")}`, { size: 9, color: soft, x: 72, gap: 4 });
    }
    p.write(`${e.kind === "answer" ? "Customer chose" : "Written"}: ${e.said}`, { gap: 3 }); p.write(`At the keyboard: ${keyboard[e.keyboard]} (${e.by}). Seal ${e.hash.slice(0, 12)}`, { size: 8.5, color: soft, gap: 6 });
  }
  p.need(150); p.head("Customer"); p.write("I read these answers, or they were read to me. I chose each one myself."); p.sign("Customer"); p.sign("Who read it back");
  return p.pdf.save();
}
const only = (view: View) => [...(view.with.worksheet ? ["Spousal Maintenance Worksheet (your own copy)"] : []), ...(view.with.agreement ? ["Written agreement (your own copy)"] : [])];
export async function filingSheet(job: Job, view: View): Promise<Uint8Array> {
  const p = await Paper.start(`${job.name}. Filing sheet. The court's words are in quotation marks.`, { title: `Filing sheet, ${job.name}` });
  p.title("Filing sheet", `${job.name}. From the court's ${cite("howFile")}.`);
  if (!view.ready) p.write("Not ready to file. Something is still open, or the customer has not read it back since the last change.", { color: red, bold: true });
  if (view.practice) p.write("Some of these are practice forms, not court forms. Do not file them.", { color: red, bold: true });
  p.head("Do not sign yet"); quote(p, quotes.sign);
  p.head("Left empty on purpose");
  for (const [a, b] of [["Social Security numbers, on the cover sheet", "We never ask for them. The customer writes them by hand."], ["Case Number", quotes.noCase.words.en], ["ATLAS Number and Lawyer's Bar Number", "This program has no question for them."], ["Signature and date", quotes.sign.words.en]]) p.tick(a, b);
  p.head("Three sets"); quote(p, quotes.copies); quote(p, quotes.sets);
  const extra = only(view), names = (l: FormId[]) => [...l.map((f) => `${sources[f].name.en} (${sources[f].number}, ${formDate(sources[f].date)})`), ...extra];
  p.write("Set 1, originals for the Clerk", { bold: true, gap: 2 }); for (const n of names(formIds)) p.tick(n);
  const rest = formIds.filter((f) => f !== "cover"); p.write("Set 2, copies for the other person", { bold: true, gap: 2 }); for (const n of names(rest)) p.tick(n);
  p.write("Set 3, copies for the customer", { bold: true, gap: 2 }); for (const n of names(rest)) p.tick(n);
  p.write("The cover sheet goes only to the Clerk.", { bold: true, gap: 2 }); quote(p, quotes.noCopy);
  p.head("File"); quote(p, quotes.hand); p.table(["Clerk's filing counter", "Address"], [180], counters.map((c) => [...c])); quote(p, quotes.fee);
  p.head("After filing"); quote(p, quotes.serve); p.write(`The court's Information Center: ${infoPhone}`);
  const read = view.findings.filter((f) => f.seen); if (read.length) { p.head("Notes the office has read"); for (const f of read) p.write(`${f.says} (${f.seen!.by}, ${when(f.seen!.at)})`, { size: 9.5, gap: 4 }); }
  return p.pdf.save();
}
/** One set as one file, in the court's order, with the boxes printed in so they can't be changed. */
export async function setPaper(papers: { form: FormId; bytes: Uint8Array }[], set: 1 | 2 | 3): Promise<Uint8Array> {
  const out = await PDFDocument.create(); out.setTitle(["Set 1, originals for the Clerk", "Set 2, copies for the other person", "Set 3, copies for the customer"][set - 1]); out.setLanguage("en-US");
  for (const p of papers) { if (p.form === "cover" && set !== 1) continue; const one = await PDFDocument.load(p.bytes); one.getForm().flatten({ updateFieldAppearances: false });
    // Flattening draws the boxes on the page and takes the fields away, but leaves the page pointing at them. Some printers and readers complain.
    for (const page of one.getPages()) { const list = page.node.Annots(); for (let i = (list?.size() ?? 0) - 1; i >= 0; i--) if (!list!.lookup(i)) list!.remove(i); }
    for (const page of await out.copyPages(one, one.getPageIndices())) out.addPage(page); }
  return out.save();
}
