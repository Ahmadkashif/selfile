import { afterEach, expect, test, vi } from "vitest";
import { marisolAnswers } from "@/product/made-up";
import { arizonaDay } from "@/site/day";
import { signUp } from "./helpers";

afterEach(() => { vi.useRealTimers(); });

test.each([["2027-01-15T01:00:00Z", "2027-01-14"], ["2027-01-15T06:59:59Z", "2027-01-14"], ["2027-01-15T07:00:00Z", "2027-01-15"], ["2027-07-15T06:59:59Z", "2027-07-14"], ["2027-01-01T05:00:00Z", "2026-12-31"]])("at %s it is %s in Arizona", (now, day) => { expect(arizonaDay(now)).toBe(day); });

test("the notes on dates go by the day in Arizona, also in the evening", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-15T01:00:00Z") });
  const p = await signUp(), { job } = await p.ok("POST", "/api/jobs", { name: "File 27-014", lang: "en" }), url = `/api/jobs/${job.id}`;
  const notes = async (question: string, answer: unknown) => (await p.ok("POST", `${url}/entries`, { do: "answer", question, answer, keyboard: "customer" })).view.findings.map((f: { id: string }) => f.id);
  const married = (date: string) => notes("marriage", { fields: { ...(marisolAnswers.marriage as { fields: Record<string, string> }).fields, date } });
  expect(await married("2027-01-14")).not.toContain("marriage:date");
  expect(await married("2027-01-15")).toContain("marriage:date");
  await notes("pregnancy", { picks: ["bIs"] });
  expect(await notes("baby", { fields: { date: "2027-01-14" } })).not.toContain("baby:date");
  expect(await notes("baby", { fields: { date: "2027-01-13" } })).toContain("baby:date");
  expect((await p.get("/api/workspace/export")).headers.get("content-disposition")).toContain("2027-01-14");
});
