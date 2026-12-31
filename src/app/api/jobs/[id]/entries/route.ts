import { z } from "zod";
import { questionById } from "@/engine";
import { readAnswer } from "@/product/answers";
import { addAnswer, addEntry, assertOpen, type Job, viewOf } from "@/product/jobs";
import { api } from "@/server/api";
import { notFound, Oops } from "@/server/errors";

const by = z.enum(["customer", "office"], "Say who is at the keyboard first.");
const words = (max: number, what: string) => z.string().trim().min(1, what).max(max);
const Entry = z.discriminatedUnion("do", [
  z.object({ do: z.literal("answer"), question: z.string().max(40), answer: z.unknown(), keyboard: by }),
  z.object({ do: z.literal("asked"), question: z.string().max(40).nullable(), words: words(1000, "Write what the customer asked"), next: z.enum(["lawyer", "phone", "read"]), keyboard: by }),
  z.object({ do: z.literal("seen"), finding: z.string().max(80), says: z.string().max(2000) }),
  z.object({ do: z.enum(["with", "without"]), paper: z.enum(["worksheet", "agreement"]) }),
  z.object({ do: z.literal("readback"), name: words(80, "Type the customer's name"), keyboard: by }),
]);
const next = { lawyer: "We told the customer to ask a lawyer.", phone: "We gave the customer the number of the court's Information Center.", read: "We read the court's own lines to the customer again." };
const papers = { worksheet: "Spousal Maintenance Worksheet", agreement: "A copy of the written agreement" };

export const POST = api(async ({ ws, params, body }) => {
  const job = ws.data.get<Job>("job", params.id, "That job"), e = await body(Entry); assertOpen(job);
  if (e.do === "answer") { const q = questionById.get(e.question); if (!q) throw notFound("That question"); addAnswer(ws.id, job, q.id, readAnswer(q, e.answer), e.keyboard, ws.userName); }
  else if (e.do === "asked") { if (e.question && !questionById.has(e.question)) throw notFound("That question"); addEntry(ws.id, job, { kind: "asked", keyboard: e.keyboard, by: ws.userName, question: e.question ?? undefined, said: `"${e.words}" Not answered by the office. ${next[e.next]}` }); }
  else if (e.do === "seen") { if (!viewOf(ws.id, job).findings.some((f) => f.id === e.finding && f.says === e.says && f.kind !== "open")) throw new Oops(409, "That note has changed. Reload the page and read it again."); addEntry(ws.id, job, { kind: "seen", keyboard: "office", by: ws.userName, question: e.finding, said: e.says }); }
  else if (e.do === "readback") { if (viewOf(ws.id, job).findings.some((f) => f.kind === "open")) throw new Oops(409, "Some questions are still open. The customer reads it back when all of them have an answer."); addEntry(ws.id, job, { kind: "readback", keyboard: e.keyboard, by: e.keyboard === "customer" ? e.name : `${ws.userName}, for ${e.name}`, said: `${e.name}: "I read these answers, or they were read to me. I chose each one myself."` }); }
  else addEntry(ws.id, job, { kind: e.do, keyboard: "office", by: ws.userName, question: e.paper, said: `${papers[e.paper]}: ${e.do === "with" ? "with the papers" : "not with the papers"}.` });
  return { view: viewOf(ws.id, ws.data.get<Job>("job", job.id)) };
});
