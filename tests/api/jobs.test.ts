import { readFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { expect, test } from "vitest";
import { asked, questions, type Answers } from "@/engine";
import { db } from "@/server/db";
import { marisolAnswers } from "@/product/made-up";
import { readFields } from "@/product/pdf";
import { pdfText } from "../pdf-text";
import { Browser, join, lastMail, type Person, signUp, upload } from "./helpers";

const bytes = async (p: Browser, url: string) => { const r = await p.get(url); if (!r.ok) throw new Error(`${r.status} ${await r.text()}`); return new Uint8Array(await r.arrayBuffer()); };
async function start(forms = true) {
  const p = await signUp(); if (forms) await p.ok("POST", "/api/court-forms/practice");
  const { job } = await p.ok("POST", "/api/jobs", { name: "File 27-014", lang: "en" }), url = `/api/jobs/${job.id}`;
  return { p, id: job.id as string, url, say: (question: string, answer: unknown, keyboard = "customer") => p.post(`${url}/entries`, { do: "answer", question, answer, keyboard }) };
}
async function answerAll(say: (q: string, a: unknown) => Promise<Response>, answers: Answers) {
  const now: Answers = {}; for (const q of questions) { const a = answers[q.id]; if (!a || !asked(now).some((x) => x.id === q.id)) continue; const r = await say(q.id, a); if (!r.ok) throw new Error(`${q.id}: ${await r.text()}`); now[q.id] = a; }
}
const readAll = async (p: Person, url: string) => { let { view } = await p.ok("GET", url); for (const f of view.findings) if (f.kind !== "open") ({ view } = await p.ok("POST", `${url}/entries`, { do: "seen", finding: f.id, says: f.says })); return view; };

test("from an empty job to papers that are ready", async () => {
  const { p, url, say } = await start();
  await answerAll(say, marisolAnswers);
  let { view } = await p.ok("GET", url); expect([view.ready, view.counts.answered === view.counts.asked, view.findings.map((f: { id: string }) => f.id)]).toEqual([false, true, ["pension"]]);
  expect(await pdfText(await bytes(p, `${url}/paper/petition`))).toContain("Not ready to file");
  view = await readAll(p, url); expect(view.ready).toBe(false);
  ({ view } = await p.ok("POST", `${url}/entries`, { do: "readback", name: "Marisol J. Tavener", keyboard: "customer" })); expect([view.ready, view.readback.by]).toEqual([true, "Marisol J. Tavener"]);
  const petition = await bytes(p, `${url}/paper/petition`); expect(await pdfText(petition)).not.toContain("Not ready to file"); expect((await readFields(petition))["support neither"]).toBe(true);
  // Any later answer makes it a proof again, until it is read back once more.
  ({ view } = await (await say("support", { picks: ["entitled"] })).json()); expect([view.ready, view.readback]).toEqual([false, null]);
});
test("the record keeps every answer, as it was shown, and can't be changed in the database", async () => {
  const { p, id, url, say } = await start();
  await say("support", { picks: ["neither"] }); const { view } = await (await say("support", { unknown: true }, "office")).json();
  expect(view.entries.map((e: Record<string, unknown>) => [e.seq, e.said, e.keyboard, e.by])).toEqual([[1, "Neither party is entitled to spousal maintenance/support (alimony)", "customer", expect.any(String)], [2, "I don't know", "office", expect.any(String)]]);
  expect(view.entries[0].shown.options.map((o: { en: string }) => o.en)).toEqual(["Neither party is entitled to spousal maintenance/support (alimony)", "Party A OR Party B is entitled to spousal maintenance/support because", "Leave these boxes empty", "I don't know"]);
  expect(view.entries[0].shown.beside[0].paper).toBe("DRDA10i 063025"); expect(view.broken).toBeNull();
  expect(() => db().prepare("update entry set said = 'x' where job_id = ?").run(id)).toThrow("never changed"); expect(() => db().prepare("delete from entry where job_id = ?").run(id)).toThrow("never removed");
  // Someone with the database file could still take the guards off. The seals show it.
  const guard = (db().prepare("select sql from sqlite_master where name = 'entry_is_not_changed'").get() as { sql: string }).sql;
  db().exec("drop trigger entry_is_not_changed"); db().prepare("update entry set said = 'Party A' where job_id = ? and seq = 1").run(id); db().exec(guard);
  expect((await p.ok("GET", url)).view.broken).toBe(1); expect(await pdfText(await bytes(p, `${url}/print?what=record`))).toContain("Line 1 is not as it was written");
});
test("an answer must be one the question can take, and an empty one is refused", async () => {
  const { p, url, say } = await start(false);
  for (const [q, a] of [["support", { picks: [] }], ["support", { picks: ["neither", "entitled"] }], ["support", { picks: ["b"] }], ["support", {}], ["ninety", { picks: ["me", "none"] }], ["marriage", { fields: { date: "2008-02-31" } }], ["marriage", { fields: { date: "June 2008" } }], ["me", { fields: { years: "ten" } }], ["names", { fields: { me: "x".repeat(200) } }]] as const) expect([q, a, (await say(q, a)).status]).toEqual([q, a, 400]);
  await say("property", { picks: ["did"] }); expect((await say("furniture", { rows: [{ what: "Sofa", who: "c", value: "1" }] })).status).toBe(400); expect((await say("furniture", { rows: [{ what: "Sofa", who: "a", value: "about 100" }] })).status).toBe(400);
  expect((await say("debtList", { rows: [] })).status).toBe(409); expect((await say("nope", { unknown: true })).status).toBe(404);
  expect((await p.post(`${url}/entries`, { do: "answer", question: "support", answer: { unknown: true } })).status).toBe(400);
  expect((await p.post(`${url}/entries`, { do: "readback", name: "x", keyboard: "customer" })).status).toBe(409);
});
test("a question for advice goes on the record and is not answered", async () => {
  const { p, url } = await start(false), { view } = await p.ok("POST", `${url}/entries`, { do: "asked", question: "support", words: "Should I ask for it?", next: "lawyer", keyboard: "office" });
  expect(view.entries[0]).toMatchObject({ kind: "asked", said: "\"Should I ask for it?\" Not answered by the office. We told the customer to ask a lawyer." }); expect(view.answers.support).toBeUndefined();
});
test("a file that is not a known form is turned away and not kept", async () => {
  const { p, url } = await start(false), send = (name: string, data: BlobPart) => p.ok("POST", "/api/court-forms", upload(name, data));
  const good = readFileSync("assets/practice/health.pdf"), bad = Buffer.from(good); bad[bad.length - 3] ^= 1;
  expect((await send("a.pdf", bad)).took[0]).toMatchObject({ form: null, says: expect.stringContaining("don't know this version") }); expect((await p.ok("GET", "/api/files")).files).toHaveLength(0);
  expect((await send("a.pdf", good)).took[0]).toMatchObject({ form: "health" }); const { files } = await p.ok("GET", "/api/files"); expect(files).toHaveLength(1);
  expect((await p.call("DELETE", `/api/files/${files[0].id}`)).status).toBe(409); expect((await p.get(`${url}/paper/petition`)).status).toBe(409);
});
test("the office is asked once a month whether the forms are still current", async () => {
  const { p, url } = await start(), stale = async () => (await p.ok("GET", url)).view.findings.some((f: { id: string }) => f.id === "forms:stale");
  db().prepare("update court_form set practice = 0, checked_at = '2026-01-01T00:00:00.000Z' where workspace_id = ?").run(p.ws); expect(await stale()).toBe(true);
  await p.ok("POST", "/api/court-forms/checked"); expect(await stale()).toBe(false);
});
test("a job with a child in common never leaves proof", async () => {
  const { p, url, say } = await start(); await answerAll(say, { ...marisolAnswers, children: { picks: ["leave"] } }); await readAll(p, url);
  expect((await p.ok("POST", `${url}/entries`, { do: "readback", name: "x", keyboard: "customer" })).view.ready).toBe(false);
});
test("three sets, and the cover sheet only in the first", async () => {
  const { p, url, say } = await start(); await answerAll(say, marisolAnswers);
  const [a, b, c] = await Promise.all([1, 2, 3].map(async (n) => pdfText(await bytes(p, `${url}/print?what=set${n}`))));
  expect([a, b, c].map((t) => t.includes("Practice cover sheet"))).toEqual([true, false, false]); for (const t of [a, b, c]) { expect(t).toContain("Practice petition"); expect(t).toContain("Marisol J. Tavener"); }
  // Nothing on a page may point at a field that was taken away.
  const set = await PDFDocument.load(await bytes(p, `${url}/print?what=set1`)); for (const page of set.getPages()) { const list = page.node.Annots(); for (let i = 0; i < (list?.size() ?? 0); i++) expect(list!.lookup(i)).toBeDefined(); }
  const sheet = await pdfText(await bytes(p, `${url}/print?what=filing`)); for (const s of ["Not ready to file", "practice forms", "in front of a notary", "602-506-3204", "201 West Jefferson"]) expect(sheet).toContain(s);
});
test("items past the last line are on the note and not on the paper", async () => {
  const { p, url, say } = await start(); await answerAll(say, { ...marisolAnswers, furniture: { rows: Array.from({ length: 7 }, (_, i) => ({ what: `Chair ${i + 1}`, who: "a", value: "5" })) } });
  const text = await pdfText(await bytes(p, `${url}/paper/petition`)); expect(text).toContain("Chair 6"); expect(text).not.toContain("Chair 7"); expect((await p.ok("GET", url)).view.findings.find((f: { id: string }) => f.id === "lines:furniture").says).toContain("Chair 7");
});
test("places on the paper lead back to the question", async () => {
  const { p, url, say } = await start(); await answerAll(say, marisolAnswers); const { places, pages } = await p.ok("GET", `${url}/paper/petition?places`);
  expect(pages).toHaveLength(5); expect(places.filter((x: { q: string }) => x.q === "support")).toHaveLength(1); for (const x of places) expect(questions.some((q) => q.id === x.q)).toBe(true);
});
test("closing, opening again and deleting", async () => {
  const { p, id, url, say } = await start(); await say("support", { unknown: true }); await p.ok("PATCH", url, { closed: true }); expect((await say("support", { unknown: true })).status).toBe(409);
  await p.ok("PATCH", url, { closed: false }); expect((await say("support", { unknown: true })).status).toBe(200);
  const guest = await join(p); expect((await guest.call("DELETE", url)).status).toBe(403); await p.ok("DELETE", url); expect(db().prepare("select count(*) n from entry where job_id = ?").get(id)).toEqual({ n: 0 });
});

const linkFor = async (p: Person, url: string, days = 3) => { const { link, code } = await p.ok("POST", `${url}/link`, { do: "make", days }); return { path: `/api/shared/${link.url.split("/s/")[1]}`, address: link.url as string, code: code as string, ends: link.expiresAt as string }; };
test("the customer's link opens only with the code, and its answers go on the record", async () => {
  const { p, url } = await start(), { path, code, ends } = await linkFor(p, url), c = new Browser(), say = (q: string, a: unknown) => c.post(path, { do: "answer", question: q, answer: a });
  expect(Date.parse(ends) - Date.now()).toBeLessThan(3 * 86400_000 + 5000);
  expect((await say("support", { unknown: true })).status).toBe(401); expect((await c.post(path, { do: "code", code: code === "000000" ? "000001" : "000000" })).status).toBe(403);
  await c.ok("POST", path, { do: "code", code }); expect(c.cookies.has("page")).toBe(true);
  await answerAll(say, marisolAnswers); const { page } = await (await say("email", { fields: { email: "a@example.com" } })).json();
  expect(JSON.stringify(page)).not.toMatch(/1820 W Sample|5 Main Street|a@example\.com|File 27-014|Workshop|77 N Example/); expect(page.hidden).toEqual(["contact", "coverMeWork", "email", "spouse", "coverSpouseContact", "coverSpouseWork"]);
  await c.ok("POST", path, { do: "asked", question: "support", words: "Which one is better?" }); await c.ok("POST", path, { do: "readback", name: "Marisol J. Tavener" });
  const { view } = await p.ok("GET", url); expect(view.entries.at(-1)).toMatchObject({ kind: "readback", keyboard: "link", by: "Marisol J. Tavener" }); expect(view.entries[0].keyboard).toBe("link");
  await c.ok("POST", path, { do: "leave" }); expect((await say("support", { unknown: true })).status).toBe(401);
});
test("five wrong codes end the code, a new code ends the old page, and stopping ends it all at once", async () => {
  const { p, url } = await start(false), one = await linkFor(p, url), bad = one.code === "111111" ? "222222" : "111111", c = new Browser(), q = { do: "answer", question: "support", answer: { unknown: true } };
  for (let i = 0; i < 5; i++) expect((await c.post(one.path, { do: "code", code: bad })).status).toBe(403); expect((await c.post(one.path, { do: "code", code: one.code })).status).toBe(403);
  const { code } = await p.ok("POST", `${url}/link`, { do: "code" }); await c.ok("POST", one.path, { do: "code", code }); await c.ok("POST", one.path, q);
  const next = await p.ok("POST", `${url}/link`, { do: "code" }); expect((await c.post(one.path, q)).status).toBe(401); await c.ok("POST", one.path, { do: "code", code: next.code }); await c.ok("POST", one.path, q);
  await p.ok("POST", `${url}/link`, { do: "stop" }); expect((await c.post(one.path, q)).status).toBe(404);
});
test("the email says only that there is a page to fill in", async () => {
  const { p, url } = await start(false); await p.ok("PATCH", url, { name: "Tavener divorce" }); const { address, code } = await linkFor(p, url); await p.ok("POST", `${url}/link`, { do: "email", to: "customer@example.com" });
  const m = lastMail("customer@example.com")!; expect(m.subject).toBe("A page to fill in"); expect(m.body.replace(address, "")).toBe("Here is a page to fill in:\n\n\nIt asks for a code. You get the code by phone or in person.\n"); expect(m.body).not.toContain(code); expect(address).toMatch(/\/s\/[\w-]{22}$/);
});
test("the sample opens with three jobs, one of them ready", async () => {
  const s = new Browser(); await s.ok("POST", "/api/sample"); const { jobs } = await s.ok("GET", "/api/jobs"), ready: [string, boolean, number | null][] = [];
  for (const j of jobs) { const { view } = await s.ok("GET", `/api/jobs/${j.id}`); ready.push([j.name, view.ready, view.broken]); }
  expect(ready.sort()).toEqual([["Sample: Brandvold", false, null], ["Sample: Lindqvist", false, null], ["Sample: Tavener", true, null]]);
});
