import type { Scoped } from "../server/scoped.ts";
import { asked, noAdvice, questions, type Answers } from "../engine/index.ts";
import { takePractice } from "./court-forms.ts";
import { addAnswer, addEntry, type Job, type Keyboard, viewOf } from "./jobs.ts";
import { idaAnswers, marisolAnswers, oseiAnswers } from "./made-up.ts";

/** Fills a sample workspace. Used by "try it with sample data" and by `npm run seed`. Keep every name made up. */
export async function seedSample({ id, data }: { id: string; data: Scoped }) {
  await takePractice(id, null, "Sample office");
  /** 14:02 in Phoenix, some days ago, and a little later for each line. */
  const clock = (days: number) => { const d = new Date(Date.now() - days * 86400_000); d.setUTCHours(21, 2, 10, 0); let t = d.getTime(); return () => new Date((t += 34_000 + ((t / 1000) % 41) * 1000)).toISOString(); };
  const open = (name: string, answers: Answers, keyboard: Keyboard, by: string, days: number, extra: Partial<Job> = {}) => {
    const at = clock(days), job = data.insert<Job>("job", { name, created_at: at(), ...extra }), now: Answers = {};
    for (const q of questions) { const a = answers[q.id]; if (!a || !asked(now).some((x) => x.id === q.id)) continue; addAnswer(id, job, q.id, a, keyboard, by, at()); now[q.id] = a; }
    return { job, at };
  };
  const seen = ({ job, at }: ReturnType<typeof open>, ids?: string[]) => { for (const f of viewOf(id, job).findings) if (f.kind !== "open" && (!ids || ids.includes(f.id))) addEntry(id, job, { kind: "seen", keyboard: "office", by: "Sample preparer", question: f.id, said: f.says, at: at() }); };

  open("Sample: Brandvold", idaAnswers, "office", "Sample preparer", 1);
  const osei = open("Sample: Lindqvist", oseiAnswers, "link", "Customer", 2);
  addEntry(id, osei.job, { kind: "asked", keyboard: "link", by: "Customer", question: "supportWhy", at: osei.at(), said: `"Which of these reasons would the judge accept?" Sent from the customer's page. The page answered: "${noAdvice}"` });
  const marisol = open("Sample: Tavener", { ...marisolAnswers, support: { unknown: true } }, "customer", "Sample preparer", 3);
  addAnswer(id, marisol.job, "support", marisolAnswers.support!, "customer", "Sample preparer", marisol.at());
  seen(marisol);
  addEntry(id, marisol.job, { kind: "readback", keyboard: "customer", by: "Marisol J. Tavener", said: "Marisol J. Tavener: \"I read these answers, or they were read to me. I chose each one myself.\"", at: marisol.at() });
}
