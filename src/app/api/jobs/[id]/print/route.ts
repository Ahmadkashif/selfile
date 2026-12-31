import { formIds } from "@/engine";
import { type Job, paperOf, viewOf } from "@/product/jobs";
import { filingSheet, recordPaper, setPaper } from "@/product/print/papers";
import { api, download } from "@/server/api";
import { notFound } from "@/server/errors";

const names: Record<string, string> = { record: "record", filing: "filing sheet", set1: "set 1 Clerk", set2: "set 2 other person", set3: "set 3 customer" };
export const GET = api(async ({ ws, params, req }) => {
  const job = ws.data.get<Job>("job", params.id, "That job"), what = new URL(req.url).searchParams.get("what") ?? "", view = viewOf(ws.id, job); if (!names[what]) throw notFound("That paper");
  const make = async () => { if (what === "record") return recordPaper(job, view, ws.name); if (what === "filing") return filingSheet(job, view); const papers = []; for (const form of formIds) papers.push({ form, bytes: await paperOf(ws.id, job, form, view) }); return setPaper(papers, Number(what.at(-1)) as 1 | 2 | 3); };
  return download(new Uint8Array(await make()), `${job.name} ${names[what]}.pdf`, "application/pdf");
});
