/**
 * Draws our own short practice forms. They hold every box the program can fill, in our words, and say on every
 * page that they are not court forms. The sample and the tests use them, so no court form is kept here.
 */
import { writeFileSync } from "node:fs";
import { PDFDocument, type PDFFont, type PDFPage, rgb, StandardFonts } from "pdf-lib";
import type { Edition, FormId } from "../src/engine/types.ts";
import { edition } from "./editions.ts";

const ink = rgb(0.1, 0.1, 0.14), pale = rgb(0.45, 0.45, 0.5), M = 50;
class Sheet {
  pdf: PDFDocument; f: PDFFont; b: PDFFont; page!: PDFPage; y = 0; n = 0; title: string; slots: Record<string, string> = {}; empty: Record<string, string> = {};
  constructor(pdf: PDFDocument, f: PDFFont, b: PDFFont, title: string) { this.pdf = pdf; this.f = f; this.b = b; this.title = title; this.next(); }
  next() {
    this.page = this.pdf.addPage([612, 792]); this.n++; this.y = 742;
    this.page.drawRectangle({ x: 0, y: 762, width: 612, height: 30, color: rgb(1, 0.86, 0.3) });
    this.page.drawText("Practice form, not a court form", { x: M, y: 772, size: 12, font: this.b, color: ink });
    this.page.drawText(`${this.title}, page ${this.n}. Drawn for practice. Do not file it.`, { x: M, y: 28, size: 8, font: this.f, color: pale });
  }
  room(h: number) { if (this.y - h < 48) this.next(); }
  say(s: string, x = M, size = 10, bold = false) { this.page.drawText(s, { x, y: this.y, size, font: bold ? this.b : this.f, color: ink }); }
  head(s: string) { this.room(50); this.y -= 24; this.say(s, M, 11.5, true); this.y -= 6; }
  text(slot: string, x: number, w: number, empty = false) { const t = this.pdf.getForm().createTextField(slot.replaceAll(".", " ")); t.addToPage(this.page, { x, y: this.y - 4, width: w, height: 15, borderWidth: 0.6, borderColor: pale, font: this.f }); (empty ? this.empty : this.slots)[slot] = slot.replaceAll(".", " "); }
  box(slot: string, x: number, empty = false) { const c = this.pdf.getForm().createCheckBox(slot.replaceAll(".", " ")); c.addToPage(this.page, { x, y: this.y - 2, width: 11, height: 11, borderWidth: 0.9, borderColor: ink }); (empty ? this.empty : this.slots)[slot] = slot.replaceAll(".", " "); }
  line(label: string, slot: string, w = 330, empty = false) { this.room(20); this.y -= 20; this.say(label); this.text(slot, 562 - w, w, empty); }
  tick(slot: string, label: string) { this.room(18); this.y -= 18; this.box(slot, M + 6); this.say(label, M + 24); }
  ticks(...l: [string, string][]) { this.room(18); this.y -= 18; l.forEach(([s, t], i) => { const x = M + 6 + (i * 506) / l.length; this.box(s, x); this.say(t, x + 18); }); }
  list(name: string, label: string, n: number, on: boolean, value = "Value") {
    this.room(34 + n * 19); this.y -= 22; if (on) this.box(`${name}.on`, M + 6);
    this.say(label, M + 24, 10, true); this.say("Party A", 385, 9); this.say("Party B", 435, 9); this.say(value, 490, 9);
    for (let i = 1; i <= n; i++) { this.y -= 19; this.text(`${name}.${i}.what`, M + 24, 300); this.box(`${name}.${i}.a`, 395); this.box(`${name}.${i}.b`, 445); this.say("$", 480); this.text(`${name}.${i}.value`, 488, 74); }
  }
  top() {
    this.y -= 4; for (const [s, l] of [["head.name", "Person filing"], ["head.street", "Address"], ["head.city", "City, state, zip"], ["head.phone", "Telephone"], ["head.email", "Email"]]) this.line(l, s, 380);
    this.line("ATLAS number (left empty)", "atlas", 380, true); this.line("Bar number (left empty)", "bar", 380, true);
    this.ticks(["head.self", "No lawyer"], ["head.attorney", "Lawyer"]); this.line("Case number (left empty)", "case", 380, true);
  }
  parties() { this.line("Party A, the person filing", "a", 380); this.line("Party B, the other person", "b", 380); }
}
const draw: Record<FormId, [string, (s: Sheet) => void]> = {
  petition: ["Practice petition", (s) => {
    s.top(); s.parties();
    for (const [w, t] of [["me", "1. About me"], ["sp", "2. About my spouse"]]) { s.head(t); s.line("Name", `${w}.name`); s.line("Address", `${w}.address`); s.line("Born", `${w}.born`, 130); s.line("Job", `${w}.job`); s.line("Time in Arizona", `${w}.lived`, 130); }
    s.head("3. The marriage"); s.line("Date", "marriage.date", 150); s.line("Place", "marriage.place", 200); s.tick("covenant", "It is not a covenant marriage"); s.tick("broken", "It is broken beyond repair"); s.tick("conciliation", "Conciliation was tried, or would not work");
    s.head("4. The county"); s.tick("venue", "One of us lives in this county");
    s.head("5. 90 days in Arizona"); s.ticks(["ninety.me", "Me"], ["ninety.spouse", "My spouse"]);
    s.head("6.a. Community property"); s.tick("property.not", "We have none"); s.tick("property.did", "We have some, divided like this");
    for (const i of [1, 2]) { s.room(110); s.y -= 22; s.box(`land.${i}.on`, M + 6); s.say(`Land or home ${i}`, M + 24, 10, true); s.say("Party A", 385, 9); s.say("Party B", 435, 9); s.y -= 19; s.text(`land.${i}.what`, M + 24, 300); s.box(`land.${i}.a`, 395); s.box(`land.${i}.b`, 445); s.say("$", 480); s.text(`land.${i}.value`, 488, 74); for (const k of [1, 2, 3]) s.line(k === 1 ? "Legal description" : "", `land.${i}.legal.${k}`, 400); }
    s.list("furniture", "Furniture and appliances", 6, true); s.list("furnishings", "Furnishings", 5, true); s.list("others", "Other things", 4, true); s.list("pensions", "Pension and retirement", 3, true); s.room(230); s.list("vehicles", "Vehicles (make)", 2, true);
    for (const i of [1, 2]) for (const [k, l] of [["year", "year"], ["model", "model"], ["vin", "VIN"], ["lien", "lien holder"]]) s.line(`Vehicle ${i}, ${l}`, `vehicles.${i}.${k}`, 200);
    s.head("6.b. Separate property"); s.tick("separate.meNone", "I brought none"); s.tick("separate.spouseNone", "My spouse brought none"); s.tick("separate.meSome", "I brought some, and want it"); s.tick("separate.spouseSome", "My spouse brought some, and should have it"); s.list("sep", "Separate property", 3, false);
    s.head("7.a. Community debts"); s.tick("debts.not", "We have none"); s.tick("debts.did", "We have some, divided like this"); s.list("debt", "Debt", 5, false, "Owed");
    s.head("7.b. Separate debts"); s.tick("separateDebts.none", "Neither of us had any"); s.tick("separateDebts.meSome", "I had some, and should pay it"); s.tick("separateDebts.spouseSome", "My spouse had some, and should pay it"); s.list("sepdebt", "Debt", 3, false, "Owed");
    s.head("8. Tax returns"); s.tick("tax.after", "Separate returns once the decree is signed"); s.tick("tax.before", "For the years before:"); s.ticks(["tax.joint", "Joint returns"], ["tax.separate", "Separate returns"]);
    s.head("9. Spousal maintenance"); s.tick("support.neither", "Neither of us is entitled to it"); s.tick("support.entitled", "One of us is entitled to it:"); s.ticks(["support.a", "Party A"], ["support.b", "Party B"]);
    for (const [k, l] of [["property", "Not enough property"], ["earning", "Not enough earning ability"], ["child", "Cares for a child who needs it"], ["gave", "Gave to the other's career"], ["long", "Long marriage, and age"]]) s.tick(`support.${k}`, l);
    s.head("10. Pregnancy"); s.ticks(["preg.aNot", "Party A is not"], ["preg.bNot", "Party B is not"]); s.ticks(["preg.aIs", "Party A is"], ["preg.bIs", "Party B is"]); s.line("Due date", "preg.due", 130); s.tick("preg.both", "Both are the parents"); s.ticks(["preg.pA", "Party A is not a parent"], ["preg.pB", "Party B is not a parent"]);
    s.head("11. Written agreement"); s.tick("agree.have", "We signed one, and a copy is here"); s.tick("agree.not", "We have not signed one");
    s.head("Requests to the court"); s.tick("ask.dissolve", "A. End the marriage"); s.room(66);
    for (const [t, k] of [["B. Married name", ""], ["B. Name to go back to", "2"]]) { s.y -= 20; s.say(t); ["first", "middle", "last"].forEach((p, i) => s.text(`name.${p}${k}`, 190 + i * 126, 120)); }
    s.tick("ask.support", "C. Order spousal maintenance, paid by:"); s.ticks(["ask.support.a", "Party A"], ["ask.support.b", "Party B"]); s.line("Dollars a month", "ask.support.amount", 130); s.line("For how many months", "ask.support.months", 60);
    s.tick("ask.property", "D. Divide the community property"); s.tick("ask.debts", "E. Order each of us to pay the community debts"); s.line("Living apart since", "ask.apart", 130); s.tick("ask.separate", "F. Separate property and debt stay with each of us");
    s.room(100); for (const i of [1, 2, 3, 4]) s.line(i === 1 ? "G. Anything else" : "", `ask.other.${i}`, 400);
    s.room(70); s.y -= 46; s.say("Signature: ______________________   Date: ______________   Notary or clerk: ______________________");
  }],
  cover: ["Practice cover sheet", (s) => {
    s.top(); s.parties(); s.head("People"); s.line("Social Security numbers (written by hand)", "ssn", 250, true);
    for (const [w, t] of [["me", "Party A"], ["sp", "Party B"]]) { s.head(t); s.ticks([`${w}.male`, "Male"], [`${w}.female`, "Female"]); for (const [k, l] of [["born", "Born"], ["street", "Mailing address"], ["city", "City, state, zip"], ["phone", "Phone"], ["email", "Email"]]) s.line(l, `${w}.${k}`, 250); s.ticks([`${w}.texts.yes`, "Texts: yes"], [`${w}.texts.no`, "Texts: no"]); for (const [k, l] of [["name", "Employer"], ["street", "Employer address"], ["city", "Employer city, state, zip"], ["phone", "Employer phone"], ["fax", "Employer fax"]]) s.line(l, `${w}.work.${k}`, 250); }
    s.head("Type of case"); s.ticks(["type.divorce", "Divorce"], ["type.annulment", "Annulment"], ["type.other", "Other"]); s.ticks(["type.separation", "Legal separation"], ["type.protection", "Protection"]);
    s.head("Interpreter"); s.ticks(["interpreter.no", "No"], ["interpreter.yes", "Yes"]); s.line("Language", "language", 160);
  }],
  summons: ["Practice summons", (s) => { s.top(); s.parties(); s.line("To", "to", 380); }],
  injunction: ["Practice injunction", (s) => { s.top(); s.parties(); for (const [w, t] of [["me", "Party A"], ["sp", "Party B"]]) { s.head(t); s.line("Name", `${w}.name`, 250); s.ticks([`${w}.male`, "Male"], [`${w}.female`, "Female"]); for (const [k, l] of [["height", "Height"], ["weight", "Weight"], ["licence", "Licence, last 4"], ["born", "Born"]]) s.line(l, `${w}.${k}`, 160); } }],
  health: ["Practice health notice", (s) => { s.y -= 10; s.parties(); s.line("Case number (left empty)", "case", 200, true); }],
  creditors: ["Practice creditors notice", (s) => { s.top(); s.parties(); }],
};
const all: Edition[] = [];
for (const [form, [title, d]] of Object.entries(draw) as [FormId, (typeof draw)[FormId]][]) {
  const pdf = await PDFDocument.create(); const when = new Date("2027-01-01T00:00:00Z");
  pdf.setTitle(`${title}. Practice form, not a court form`); pdf.setCreationDate(when); pdf.setModificationDate(when); pdf.setLanguage("en-US");
  const s = new Sheet(pdf, await pdf.embedFont(StandardFonts.Helvetica), await pdf.embedFont(StandardFonts.HelveticaBold), title); d(s);
  const bytes = await pdf.save({ useObjectStreams: false }); writeFileSync(`assets/practice/${form}.pdf`, bytes);
  all.push(await edition(form, bytes, s.slots, s.empty, { number: `PRACTICE ${form}`, date: "010127", practice: true }));
}
writeFileSync("src/engine/editions/practice.json", `[\n${all.map((e) => JSON.stringify(e)).join(",\n")}\n]\n`);
console.log(all.map((e) => `${e.form}: ${e.pages.length} pages, ${Object.keys(e.slots).length} places`).join("; "));
