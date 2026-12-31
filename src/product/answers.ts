import { isUnknown, optionsOf, type Answer, type Question, type Row } from "../engine/index.ts";
import { Oops } from "../server/errors.ts";

const day = (s: string) => /^(1[89]|20)\d\d-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
const money = (s: string) => /^\$?\s?\d{1,3}(,?\d{3})*(\.\d{1,2})?$/.test(s);
const text = (v: unknown, max: number, what: string) => {
  if (v === undefined || v === null) return "";
  if (typeof v !== "string") throw new Oops(400, `${what} must be words.`);
  const s = v.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim();
  if (s.length > max) throw new Oops(400, `${what} is too long. The most is ${max} letters.`);
  return s;
};
const record = (v: unknown): Record<string, unknown> => { if (!v || typeof v !== "object" || Array.isArray(v)) throw new Oops(400, "That answer can't be read."); return v as Record<string, unknown>; };

/** Accepts only what the question on the screen can take. An empty choice is refused, never filled in. */
export function readAnswer(q: Question, raw: unknown): Answer {
  const g = record(raw);
  if (g.unknown === true) return { unknown: true };
  if (q.kind === "one" || q.kind === "many") {
    const given = Array.isArray(g.picks) ? [...new Set(g.picks)] : [], ids = optionsOf(q).map((o) => o.id);
    if (!given.length) throw new Oops(400, "Nothing is chosen yet.");
    if (given.some((x) => !ids.includes(x as string))) throw new Oops(400, "That choice is not on the form.");
    if (q.kind === "one" && given.length > 1) throw new Oops(400, "This question takes one choice.");
    if (q.kind === "many" && given.length > 1 && given.includes(q.none.id)) throw new Oops(400, `"${q.none.words.en}" can't go with another choice.`);
    return { picks: ids.filter((i) => given.includes(i)) };
  }
  if (q.kind === "fields") {
    const f = record(g.fields), out: Record<string, string> = {};
    for (const x of q.fields) {
      const s = text(f[x.id], x.max ?? 120, x.words.en);
      if (s && x.kind === "date" && !day(s)) throw new Oops(400, `${x.words.en}: write a full date.`);
      if (s && x.kind === "money" && !money(s)) throw new Oops(400, `${x.words.en}: write an amount in numbers, such as 1,250.`);
      if (s && x.kind === "number" && !/^\d+$/.test(s)) throw new Oops(400, `${x.words.en}: write a whole number.`);
      out[x.id] = s;
    }
    return { fields: out };
  }
  if (!Array.isArray(g.rows) || g.rows.length > 40) throw new Oops(400, "That list can't be read.");
  const rows = g.rows.map((r): Row => {
    const x = record(r), who = x.who ?? "";
    if (!["", "a", "b", "both"].includes(who as string)) throw new Oops(400, "That party is not on the form.");
    const row: Row = { what: text(x.what, 90, "The item"), who: who as Row["who"], value: text(x.value, 20, "The value") };
    if (row.value && !money(row.value)) throw new Oops(400, `"${row.what || "The item"}": write the value in numbers, such as 1,250.`);
    if (q.list === "car") Object.assign(row, { year: text(x.year, 4, "The year"), model: text(x.model, 40, "The model"), vin: text(x.vin, 20, "The VIN"), lien: text(x.lien, 40, "The lien holder") });
    if (q.list === "land") row.legal = text(x.legal, 300, "The legal description");
    return row;
  }).filter((r) => Object.values(r).some(Boolean));
  if (rows.some((r) => !r.what)) throw new Oops(400, "One line has no name for the item.");
  return { rows };
}
export { isUnknown };
