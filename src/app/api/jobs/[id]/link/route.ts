import { z } from "zod";
import { assertOpen, type Job, newCode } from "@/product/jobs";
import { api } from "@/server/api";
import { sendMail } from "@/server/email";
import { Oops } from "@/server/errors";
import { extendShare, getShare, makeShare, stopShare } from "@/server/share";

const Ask = z.discriminatedUnion("do", [
  z.object({ do: z.literal("make"), days: z.union([z.literal(1), z.literal(3), z.literal(7), z.literal(14)]) }),
  z.object({ do: z.literal("code") }), z.object({ do: z.literal("stop") }),
  z.object({ do: z.literal("email"), to: z.email("Write a full email address").max(200) }),
]);
export const POST = api(async ({ ws, params, body }) => {
  const job = ws.data.get<Job>("job", params.id, "That job"), a = await body(Ask);
  if (a.do === "stop") { stopShare(ws, "job", job.id); ws.data.update("job", job.id, { code_hash: null }); return { link: null }; }
  assertOpen(job);
  if (a.do === "make") { const old = getShare(ws, "job", job.id), link = old ? extendShare(ws, "job", job.id, a.days) : makeShare(ws, "job", job.id, { days: a.days }); return { link, code: newCode(ws.id, job.id) }; }
  const link = getShare(ws, "job", job.id); if (!link) throw new Oops(409, "There is no working link. Make one first.");
  if (a.do === "code") return { link, code: newCode(ws.id, job.id) };
  // Someone else may read this inbox: no names, no office and nothing about the case.
  const sent = await sendMail({ to: a.to, subject: "A page to fill in", text: `Here is a page to fill in:\n${link.url}\n\nIt asks for a code. You get the code by phone or in person.\n` });
  ws.record("link.emailed", job.name);
  return { link, sent };
});
