import { createHash, createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { answersIn, asked, check, cite, fill, type Finding, type FormId, formIds, type Kind, lay, type Lang, type Mark, type Office, questionById, said, sealText, short, shown, sources, type Answer, type Answers, type Entry } from "../engine/index.ts";
import { editionOf } from "../engine/editions/index.ts";
import { db } from "../server/db.ts";
import { env } from "../server/env.ts";
import { Oops } from "../server/errors.ts";
import { readFile } from "../server/files.ts";
import { scoped } from "../server/scoped.ts";
import { fillPdf } from "./pdf.ts";
import { arizonaDay } from "../site/day.ts";

export type Job = { id: string; workspace_id: string; name: string; lang: Lang; code_hash: string | null; tries: number; closed_at: string | null; created_at: string; updated_at: string };
export type CourtForm = { id: string; form: FormId; sha256: string; file_id: string; practice: number; checked_at: string; checked_by: string };
export type Keyboard = "customer" | "office" | "link";
type EntryRow = Omit<Entry, "shown" | "answer"> & { shown: string | null; answer: string | null };
/** The court says to check its site regularly. We ask the office to say it has, once a month. */
export const checkDays = 30;

export const entriesOf = (workspaceId: string, jobId: string): Entry[] =>
  (db().prepare("select seq, at, kind, keyboard, by, question, shown, answer, said, prev, hash from entry where job_id = ? and workspace_id = ? order by seq").all(jobId, workspaceId) as EntryRow[])
    .map((e) => ({ ...e, shown: e.shown && JSON.parse(e.shown), answer: e.answer && JSON.parse(e.answer) }));

const seal = (e: Omit<Entry, "hash">) => createHash("sha256").update(sealText(e)).digest("hex");
/** The first line whose seal does not fit what it says, or null when the whole record is as it was written. */
export function brokenAt(entries: Entry[]): number | null {
  let prev = "";
  for (const [i, e] of entries.entries()) { const { hash, ...rest } = e; if (e.seq !== i + 1 || e.prev !== prev || seal(rest) !== hash) return i + 1; prev = hash; }
  return null;
}
export type NewEntry = { kind: Kind; keyboard: Keyboard; by: string; question?: string; answer?: Answer; said: string; at?: string };
export function addEntry(workspaceId: string, job: Pick<Job, "id" | "lang">, n: NewEntry): Entry {
  return db().transaction(() => {
    const last = db().prepare("select seq, hash, at from entry where job_id = ? order by seq desc limit 1").get(job.id) as { seq: number; hash: string; at: string } | undefined;
    const q = n.question && n.kind !== "seen" ? questionById.get(n.question) : undefined;
    const e: Omit<Entry, "hash"> = { seq: (last?.seq ?? 0) + 1, at: n.at ?? new Date().toISOString(), kind: n.kind, keyboard: n.keyboard, by: n.by, question: n.question ?? null, shown: q ? shown(q, job.lang) : null, answer: n.answer ?? null, said: n.said, prev: last?.hash ?? "" };
    const whole = { ...e, hash: seal(e) };
    db().prepare("insert into entry (id, workspace_id, job_id, seq, at, kind, keyboard, by, question, shown, answer, said, prev, hash) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .run(randomUUID(), workspaceId, job.id, e.seq, e.at, e.kind, e.keyboard, e.by, e.question, e.shown && JSON.stringify(e.shown), e.answer && JSON.stringify(e.answer), e.said, e.prev, whole.hash);
    db().prepare("update job set updated_at = ? where id = ?").run(e.at, job.id);
    return whole;
  }).immediate();
}
/** Adds an answer. The question must be one this customer is asked now. */
export function addAnswer(workspaceId: string, job: Job, questionId: string, answer: Answer, keyboard: Keyboard, by: string, at?: string) {
  const q = questionById.get(questionId), now = answersIn(entriesOf(workspaceId, job.id));
  if (!q || !asked(now).some((x) => x.id === questionId)) throw new Oops(409, "That question is not asked with the answers as they stand. Reload the page.");
  return addEntry(workspaceId, job, { kind: "answer", keyboard, by, question: q.id, answer, said: said(q, answer), at });
}
export const assertOpen = (job: Job) => { if (job.closed_at) throw new Oops(409, "This job is closed. Open it again to make changes."); };

export type Seen = Finding & { seen: { by: string; at: string } | null };
export type FormState = { form: FormId; cite: string; name: string; have: boolean; practice: boolean; checkedAt: string | null; stale: boolean };
export type View = {
  answers: Answers; entries: Entry[]; findings: Seen[]; forms: FormState[]; with: { worksheet: boolean; agreement: boolean };
  /** Signed after the last answer. */
  readback: { by: string; at: string } | null;
  ready: boolean; practice: boolean; broken: number | null; counts: { asked: number; answered: number; unknown: number };
};
export const today = () => arizonaDay(new Date());

export function formsOf(workspaceId: string): FormState[] {
  const have = new Map(scoped(workspaceId).list<CourtForm>("court_form").map((f) => [f.form, f]));
  return formIds.map((form) => { const f = have.get(form), e = f && editionOf(f.sha256); return { form, cite: cite(form), name: sources[form].name.en, have: !!e, practice: !!f?.practice, checkedAt: f?.checked_at ?? null, stale: !!f && !f.practice && Date.now() - Date.parse(f.checked_at) > checkDays * 86400_000 }; });
}
const editionFor = (workspaceId: string, form: FormId) => { const f = scoped(workspaceId).list<CourtForm>("court_form", { where: { form } })[0], e = f && editionOf(f.sha256); return f && e ? { row: f, edition: e } : null; };

/** Everything about a job, worked out from its record. */
export function viewOf(workspaceId: string, job: Job): View {
  const entries = entriesOf(workspaceId, job.id), answers = answersIn(entries), forms = formsOf(workspaceId), last = (kinds: Kind[], q?: string) => entries.findLast((e) => kinds.includes(e.kind) && (q === undefined || e.question === q));
  const has = (x: string) => last(["with", "without"], x)?.kind === "with", office: Office = { worksheet: has("worksheet"), agreement: has("agreement"), forms: {}, today: today() };
  const found = check(answers, office), marks = fill(answers), questions = asked(answers);
  for (const f of formIds) {
    const got = editionFor(workspaceId, f); if (!got) continue;
    for (const u of lay(marks[f], got.edition).unfit) found.push({ id: `fit:${f}:${u.slot}`, kind: "office", form: f, q: [u.q], says: `${short[u.q]}: ${u.why === "long" ? "the words are too long for the form's line" : "some letters can't be printed in the form's type"}. That line of the ${sources[f].name.en} is left empty for writing by hand.` });
  }
  const missing = forms.filter((f) => !f.have), stale = forms.filter((f) => f.stale);
  if (missing.length) found.push({ id: "forms:missing", kind: "open", q: [], says: `Blank forms not uploaded yet: ${missing.map((f) => f.name).join(", ")}.` });
  if (stale.length) found.push({ id: "forms:stale", kind: "open", q: [], says: `Nobody has said in the last ${checkDays} days that the court still uses these forms.` });
  const seen = new Map(entries.filter((e) => e.kind === "seen").map((e) => [`${e.question}|${e.said}`, { by: e.by, at: e.at }]));
  const findings = found.map((f): Seen => ({ ...f, seen: f.kind === "open" ? null : seen.get(`${f.id}|${f.says}`) ?? null }));
  const read = last(["readback"]), changed = last(["answer"]), readback = read && read.seq > (changed?.seq ?? 0) ? { by: read.by, at: read.at } : null, broken = brokenAt(entries);
  const unknown = questions.filter((q) => { const x = answers[q.id]; return x && "unknown" in x; }).length;
  return {
    answers, entries, findings, forms, with: { worksheet: has("worksheet"), agreement: has("agreement") }, readback, broken, practice: forms.some((f) => f.practice),
    // A customer with a child in common can't use this petition at all, so those papers stay a proof whoever has seen the note.
    ready: !!readback && broken === null && findings.every((f) => f.seen && f.id !== "children"),
    counts: { asked: questions.length, answered: questions.filter((q) => answers[q.id]).length, unknown },
  };
}

export type Place = { q: string; page: number; x: number; y: number; w: number; h: number };
/** Where each written mark is on the paper, so a touch can lead to the line in the record. */
export function placesOf(workspaceId: string, job: Job, form: FormId): { pages: [number, number][]; places: Place[] } {
  const got = editionFor(workspaceId, form); if (!got) return { pages: [], places: [] };
  const marks = fill(answersIn(entriesOf(workspaceId, job.id)))[form], { ticks, lines } = lay(marks, got.edition), from = (slot: string) => (marks.find((m) => m.slot === slot) ?? marks.find((m) => slot.startsWith(`${m.slot}.`)) as Mark).q;
  return { pages: got.edition.pages, places: [...ticks, ...lines.map((l) => l.slot)].map((s) => { const [, page, x, y, w, h] = got.edition.slots[s]; return { q: from(s), page, x, y, w, h }; }) };
}
export async function paperOf(workspaceId: string, job: Job, form: FormId, view = viewOf(workspaceId, job)): Promise<Uint8Array> {
  const got = editionFor(workspaceId, form); if (!got) throw new Oops(409, `Upload the court's blank ${sources[form].name.en} first.`);
  return fillPdf(new Uint8Array(readFile(workspaceId, got.row.file_id).data), got.edition, fill(view.answers)[form], !view.ready);
}

// The customer's page. A link alone opens nothing: it also needs the code the office gives by voice.
const codeHash = (jobId: string, code: string) => createHmac("sha256", env.authSecret).update(`code:${jobId}:${code}`).digest("hex");
const TRIES = 5, HOURS = 2;
export function newCode(workspaceId: string, jobId: string): string {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  scoped(workspaceId).update("job", jobId, { code_hash: codeHash(jobId, code), tries: 0 });
  return code;
}
const equal = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
/** Checks a code. After five wrong ones it stops working and the office has to give a new one. */
export function tryCode(workspaceId: string, job: Job, code: string): string {
  const gone = () => new Oops(403, "That code does not work. Ask the office for a new one.", "code");
  const now = db().prepare("update job set tries = tries + 1 where id = ? and workspace_id = ? and code_hash is not null returning code_hash, tries").get(job.id, workspaceId) as { code_hash: string; tries: number } | undefined;
  if (!now || now.tries > TRIES) { if (now) scoped(workspaceId).update("job", job.id, { code_hash: null }); throw gone(); }
  if (!equal(codeHash(job.id, code), now.code_hash)) throw new Oops(403, now.tries === TRIES ? "That code does not work. Ask the office for a new one." : "That is not the code. Check it and try again.", "code");
  scoped(workspaceId).update("job", job.id, { tries: 0 });
  return pass(job.id, now.code_hash);
}
const sign = (jobId: string, hash: string, at: number) => createHmac("sha256", env.authSecret).update(`pass:${jobId}:${hash}:${at}`).digest("base64url");
export const pass = (jobId: string, hash: string, at = Date.now()) => `${at}.${sign(jobId, hash, at)}`;
/** The cookie works for two hours after the last answer, and stops at once when the office changes the code. */
export function mayAnswer(job: Job, cookie: string | undefined): boolean {
  const [at, mark] = (cookie ?? "").split("."); if (!job.code_hash || !mark || job.closed_at) return false;
  return Date.now() - Number(at) < HOURS * 3600_000 && Number(at) <= Date.now() && equal(mark, sign(job.id, job.code_hash, Number(at)));
}
export const passName = "page";
export const passCookie = (value: string | null) => `${passName}=${value ?? ""}; Path=/; HttpOnly; SameSite=Lax${env.appUrl.startsWith("https:") ? "; Secure" : ""}${value ? "" : "; Max-Age=0"}`;

/** Answers the customer's page does not show again, in case someone else opens it later. */
export const hiddenFromLink = ["contact", "coverMeWork", "email", "spouse", "coverSpouseContact", "coverSpouseWork"];
export type GuestView = { lang: Lang; answers: Answers; hidden: string[]; readback: boolean };
export function guestView(workspaceId: string, job: Job): GuestView {
  const v = viewOf(workspaceId, job), hidden = hiddenFromLink.filter((q) => v.answers[q]);
  return { lang: job.lang, answers: Object.fromEntries(Object.entries(v.answers).map(([q, a]) => [q, hidden.includes(q) ? { fields: {} } : a])), hidden, readback: !!v.readback };
}
