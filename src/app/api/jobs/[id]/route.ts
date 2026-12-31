import { z } from "zod";
import { type Job, viewOf } from "@/product/jobs";
import { api } from "@/server/api";
import { assertRoom } from "@/server/plans";
import { stopShare } from "@/server/share";

const Change = z.object({ name: z.string().trim().min(1).max(80), lang: z.enum(["en", "es"]), closed: z.boolean() }).partial();
export const GET = api(({ ws, params }) => { const job = ws.data.get<Job>("job", params.id, "That job"); return { job: { id: job.id, name: job.name, lang: job.lang, closed: !!job.closed_at }, view: viewOf(ws.id, job) }; });
export const PATCH = api(async ({ ws, params, body }) => {
  const { closed, ...rest } = await body(Change), old = ws.data.get<Job>("job", params.id, "That job");
  if (closed === false && old.closed_at) assertRoom(ws.id, "open jobs");
  if (closed) stopShare(ws, "job", old.id);
  const job = ws.data.update<Job>("job", old.id, { ...rest, ...(closed === undefined ? {} : { closed_at: closed ? new Date().toISOString() : null, ...(closed ? { code_hash: null } : {}) }) });
  ws.record(closed ? "job.closed" : closed === false ? "job.reopened" : "job.changed", job.name, old.name, job.name);
  return { job: { id: job.id, name: job.name, lang: job.lang, closed: !!job.closed_at } };
});
/** Takes the job and its whole record away. Owners only. */
export const DELETE = api(({ ws, params }) => { const old = ws.data.get<Job>("job", params.id, "That job"); stopShare(ws, "job", old.id); ws.data.remove("job", old.id); ws.record("job.deleted", old.name); }, { owner: true });
