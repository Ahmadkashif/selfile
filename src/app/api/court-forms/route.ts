import { formsOf } from "@/product/jobs";
import { takeForm, type Took } from "@/product/court-forms";
import { api, form } from "@/server/api";
import { Oops } from "@/server/errors";

export const GET = api(({ ws }) => ({ forms: formsOf(ws.id) }));
export const POST = api(async ({ ws, req }) => {
  const files = (await form(req)).getAll("file").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) throw new Oops(400, "Choose at least one PDF.");
  if (files.length > 20) throw new Oops(400, "Send up to 20 files at a time.");
  const took: Took[] = [];
  for (const f of files) { const t = await takeForm(ws.id, ws.userId, ws.userName, f.name.slice(0, 120), new Uint8Array(await f.arrayBuffer())); if (t.form) ws.record("form.added", t.says); took.push(t); }
  return { took, forms: formsOf(ws.id) };
});
