import { formsOf } from "@/product/jobs";
import { api } from "@/server/api";
import { db } from "@/server/db";
/** The office says it looked at the court's site today and the forms are still the current ones. */
export const POST = api(({ ws }) => {
  db().prepare("update court_form set checked_at = ?, checked_by = ? where workspace_id = ?").run(new Date().toISOString(), ws.userName, ws.id);
  ws.record("form.checked", "The court's site");
  return { forms: formsOf(ws.id) };
});
