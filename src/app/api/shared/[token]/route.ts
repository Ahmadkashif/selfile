import { z } from "zod";
import { asked, noAdvice, questionById } from "@/engine";
import { readAnswer } from "@/product/answers";
import { addAnswer, addEntry, guestView, type Job, mayAnswer, pass, passCookie, passName, tryCode, viewOf } from "@/product/jobs";
import { addressOf, answer, json } from "@/server/api";
import { notFound, Oops } from "@/server/errors";
import { limit } from "@/server/limit";
import { assertCanWrite } from "@/server/plans";
import { openShare } from "@/server/share";

const Say = z.discriminatedUnion("do", [
  z.object({ do: z.literal("code"), code: z.string().trim().regex(/^\d{6}$/, "The code has six numbers") }), z.object({ do: z.literal("leave") }),
  z.object({ do: z.literal("answer"), question: z.string().max(40), answer: z.unknown() }),
  z.object({ do: z.literal("asked"), question: z.string().max(40), words: z.string().trim().min(1, "Write your question").max(1000) }),
  z.object({ do: z.literal("readback"), name: z.string().trim().min(1, "Type your name").max(80) }),
]);
/** The customer's page. Fifty questions need more tries than one answer, so this route keeps its own count. */
export const POST = (req: Request, ctx: { params: Promise<Record<string, string>> }) => answer(req, async () => {
  const { token } = await ctx.params, visit = openShare<Job>(token, "job", addressOf(req.headers)), job = visit.row, at = visit.workspaceId, e = await json(req, Say, 60_000);
  limit(`page-write:${job.id}`, 300, 3600);
  const out = (body: object, cookie: string | null) => Response.json(body, { headers: { "cache-control": "no-store", "set-cookie": passCookie(cookie) } });
  if (e.do === "leave") return out({ ok: true }, null);
  if (job.closed_at) throw new Oops(404, "This link does not work any more. Ask the person who sent it for a new one.", "link_gone");
  if (e.do === "code") return out({ ok: true }, tryCode(at, job, e.code));
  const cookie = req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${passName}=`))?.slice(passName.length + 1);
  if (!mayAnswer(job, cookie)) throw new Oops(401, "Your time on this page has ended. Enter the code again.", "code");
  assertCanWrite(at);
  if (e.do === "answer") { const q = questionById.get(e.question); if (!q) throw notFound("That question"); addAnswer(at, job, q.id, readAnswer(q, e.answer), "link", "Customer"); }
  else if (e.do === "asked") { const now = viewOf(at, job).answers; if (!asked(now).some((q) => q.id === e.question)) throw notFound("That question"); addEntry(at, job, { kind: "asked", keyboard: "link", by: "Customer", question: e.question, said: `"${e.words}" Sent from the customer's page. The page answered: "${noAdvice}"` }); }
  else { if (viewOf(at, job).findings.some((f) => f.kind === "open" && f.q.length)) throw new Oops(409, "Some questions still have no answer."); addEntry(at, job, { kind: "readback", keyboard: "link", by: e.name, said: `${e.name}: "I read these answers. I chose each one myself."` }); }
  return out({ page: guestView(at, job) }, pass(job.id, job.code_hash!));
});
