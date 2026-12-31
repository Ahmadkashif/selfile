import { readFileSync } from "node:fs";
import { join } from "node:path";
import { editionOf } from "../engine/editions/index.ts";
import { formIds, sources, type FormId } from "../engine/index.ts";
import { db } from "../server/db.ts";
import { deleteFile, saveFile } from "../server/files.ts";
import { scoped } from "../server/scoped.ts";
import type { CourtForm } from "./jobs.ts";
import { sha256 } from "./pdf.ts";

export type Took = { name: string; form: FormId | null; says: string };
/** Keeps a blank form if it is a version we know. Any other file is turned away and nothing of it is kept. */
export async function takeForm(workspaceId: string, userId: string | null, by: string, name: string, bytes: Uint8Array): Promise<Took> {
  const e = editionOf(sha256(bytes));
  if (!e) return { name, form: null, says: "We don't know this version of the file, so nothing will be filled in on it. It may be newer than ours, changed when it was saved, or a different paper. It was not kept." };
  const data = scoped(workspaceId), old = data.list<CourtForm>("court_form", { where: { form: e.form } })[0], label = sources[e.form].name.en;
  const now = new Date().toISOString();
  if (old?.sha256 === e.sha256) { data.update("court_form", old.id, { checked_at: now, checked_by: by }); return { name, form: e.form, says: `${label}: the same form you already have.` }; }
  const file = await saveFile(workspaceId, userId, { name: `${e.number.replaceAll(" ", "-")}.pdf`, bytes }, ["application/pdf"]);
  db().transaction(() => { if (old) data.remove("court_form", old.id); data.insert("court_form", { form: e.form, sha256: e.sha256, file_id: file.id, practice: !!e.practice, checked_at: now, checked_by: by }); })();
  if (old) deleteFile(workspaceId, old.file_id);
  return { name, form: e.form, says: `${label}: known${e.practice ? ". This is a practice form, not a court form" : `, form date ${sources[e.form].date.replace(/(..)(..)(..)/, "$1/$2/$3")}`}.` };
}
export const practiceBytes = (form: FormId) => new Uint8Array(readFileSync(join(process.cwd(), "assets", "practice", `${form}.pdf`)));
export async function takePractice(workspaceId: string, userId: string | null, by: string) {
  // A court form is never swapped for a practice one.
  const have = new Set(scoped(workspaceId).list<CourtForm>("court_form").map((f) => f.form));
  for (const f of formIds) if (!have.has(f)) await takeForm(workspaceId, userId, by, `${f}.pdf`, practiceBytes(f));
}
