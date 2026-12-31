import { formIds, type FormId } from "@/engine";
import { type Job, paperOf, placesOf } from "@/product/jobs";
import { api, download } from "@/server/api";
import { notFound } from "@/server/errors";

/** The court's form with the answers in it. With ?places, where each answer is on the page. */
export const GET = api(async ({ ws, params, req }) => {
  const job = ws.data.get<Job>("job", params.id, "That job"), form = params.form as FormId; if (!formIds.includes(form)) throw notFound("That form");
  if (new URL(req.url).searchParams.has("places")) return placesOf(ws.id, job, form);
  return download(new Uint8Array(await paperOf(ws.id, job, form)), `${job.name} ${form}.pdf`, "application/pdf");
});
