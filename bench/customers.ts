/** Made-up customers whose answers fit together. The same seed always makes the same people. */
import type { Answer, Answers, Row } from "../src/engine/types.ts";

export const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
type R = () => number;
const one = <T,>(r: R, l: readonly T[]) => l[Math.floor(r() * l.length)], int = (r: R, a: number, b: number) => a + Math.floor(r() * (b - a + 1)), chance = (r: R, p: number) => r() < p;
const pick = (...picks: string[]): Answer => ({ picks }), day = (r: R, a: number, b: number) => `${int(r, a, b)}-${String(int(r, 1, 12)).padStart(2, "0")}-${String(int(r, 1, 28)).padStart(2, "0")}`;
const first = ["Ana", "Bram", "Cleo", "Dov", "Edda", "Finn", "Gita", "Hugo", "Ines", "Joaquín", "Kesi", "Lars", "Mina", "Noé", "Oona", "Piotr"], last = ["Abellard", "Brightwater", "Castañeda", "Dunmore", "Eastlake", "Fairbairn", "Galloway", "Hollis-Reyes", "Ibarra", "Jorgensen"], streets = ["Sample Street", "Example Avenue", "Placeholder Drive", "Test Lane"], towns = ["Phoenix, AZ 85007", "Mesa, AZ 85201", "Glendale, AZ 85301", "Surprise, AZ 85374"], jobs = ["Nurse", "Welder", "Cook", "Teacher", "Bus driver", "Clerk", "Roofer", "Not working"];
const things = { furniture: ["Sofa", "Bed", "Table", "Washer", "Dryer", "Dresser"], furnishings: ["Dishes", "Rugs", "Lamps", "Curtains"], others: ["Canoe", "Tools", "Camera"], pensions: ["401K", "Pension plan"], sep: ["Piano", "Ring", "Savings"], debt: ["Card", "Car loan", "Medical bill", "Store card"] };
const phone = (r: R) => `602-555-0${int(r, 100, 199)}`, money = (r: R) => String(int(r, 5, 90000)), rows = (r: R, l: string[], max: number, extra?: (r: R) => Partial<Row>): Answer => ({ rows: Array.from({ length: int(r, 1, max) }, (_, i) => ({ what: `${one(r, l)} ${i + 1}`, who: one(r, ["a", "b"] as const), value: money(r), ...extra?.(r) })) }), none: Answer = { rows: [] };

export function customer(seed: number): Answers {
  const r = rng(seed * 7919 + 13), a: Answers = {}, x = one(r, last), protectedAddress = chance(r, 0.2), property = chance(r, 0.7), debts = chance(r, 0.6);
  a.children = pick("tick"); a.names = { fields: { me: `${one(r, first)} ${x}`, spouse: `${one(r, first)} ${chance(r, 0.6) ? x : one(r, last)}` } }; a.lawyer = pick("self");
  a.address = pick(protectedAddress ? "protected" : "write"); if (!protectedAddress) a.contact = { fields: { street: `${int(r, 1, 9999)} ${one(r, streets)}`, city: one(r, towns), phone: phone(r) } };
  a.email = { fields: { email: chance(r, 0.7) ? `customer${seed}@example.com` : "" } };
  const person = () => ({ born: day(r, 1950, 1999), job: one(r, jobs), years: String(int(r, 1, 40)), months: String(int(r, 0, 11)) });
  a.me = { fields: person() }; a.spouse = { fields: { address: `${int(r, 1, 9999)} ${one(r, streets)}, ${one(r, towns)}`, ...person() } }; a.marriage = { fields: { date: day(r, 2000, 2022), place: one(r, ["Tucson, Arizona", "Reno, Nevada", "Oaxaca, Mexico"]) } };
  for (const q of ["covenant", "broken", "conciliation", "venue"]) a[q] = pick("tick"); a.ninety = one(r, [pick("me"), pick("spouse"), pick("me", "spouse")]);
  a.property = pick(property ? "did" : "not");
  if (property) {
    a.furniture = rows(r, things.furniture, 6); a.realestate = chance(r, 0.4) ? rows(r, [`${int(r, 1, 999)} ${one(r, streets)}`], 2, () => ({ legal: `LOT ${int(r, 1, 99)}, SAMPLE ACRES, Book ${int(r, 100, 999)} of Maps` })) : none;
    a.furnishings = chance(r, 0.5) ? rows(r, things.furnishings, 5) : none; a.others = chance(r, 0.5) ? rows(r, things.others, 4) : none; a.pensions = chance(r, 0.3) ? rows(r, things.pensions, 3) : none;
    a.vehicles = chance(r, 0.6) ? rows(r, ["Ford", "Honda", "Kia"], 2, () => ({ year: String(int(r, 1999, 2025)), model: one(r, ["Ranger", "Fit", "Soul"]), vin: `SAMPLE${int(r, 1e9, 9e9)}`, lien: one(r, ["None", "Sample Bank"]) })) : none;
  }
  const mine = chance(r, 0.4), theirs = chance(r, 0.4); a.separate = pick(...[mine ? "" : "meNone", theirs ? "" : "spouseNone", mine ? "meSome" : "", theirs ? "spouseSome" : ""].filter(Boolean)); if (mine || theirs) a.separateList = rows(r, things.sep, 3);
  a.debts = pick(debts ? "did" : "not"); if (debts) a.debtList = rows(r, things.debt, 5);
  const before = chance(r, 0.3); a.separateDebts = before ? pick(one(r, ["meSome", "spouseSome"])) : pick("none"); if (before) a.separateDebtList = rows(r, things.debt, 3);
  a.taxAfter = pick("tick"); a.taxBefore = pick(one(r, ["joint", "separate", "leave"]));
  const support = chance(r, 0.35), to = one(r, ["a", "b"]); a.support = pick(support ? "entitled" : "neither");
  if (support) { a.supportWho = pick(to); a.supportWhy = pick(...["property", "earning", "child", "gave", "long"].filter((_, i) => i === 0 || chance(r, 0.4))); }
  a.pregnancy = chance(r, 0.1) ? pick("aIs", "bNot") : pick("aNot", "bNot"); if ("picks" in a.pregnancy && a.pregnancy.picks[0] === "aIs") { a.baby = { fields: { date: day(r, 2027, 2027).replace(/-\d\d-/, "-05-") } }; a.parents = pick(one(r, ["both", "bNot"])); }
  a.agreement = pick(chance(r, 0.2) ? "have" : "not"); a.askDissolve = pick("tick");
  const name = chance(r, 0.4); a.askName = pick(name ? "tick" : "leave"); if (name) a.askNameWords = { fields: { first: one(r, first), middle: one(r, first), last: x, first2: one(r, first), middle2: one(r, first), last2: one(r, last) } };
  a.askSupport = pick(support ? "tick" : "leave"); if (support) { a.askSupportWho = pick(to === "a" ? "b" : "a"); a.askSupportSum = { fields: { amount: money(r), months: String(int(r, 6, 120)) } }; }
  a.askProperty = pick(property ? "tick" : "leave"); a.askDebts = pick(debts ? "tick" : "leave"); if (debts) a.apart = { fields: { date: day(r, 2024, 2026) } }; a.askSeparate = pick(one(r, ["tick", "leave"]));
  const other = chance(r, 0.3); a.askOther = pick(other ? "tick" : "leave"); if (other) a.askOtherWords = { fields: { words: one(r, ["Please send notices by mail.", "Each party keeps their own bank account.", "The dog stays with Party A."]) } };
  a.caseType = pick("divorce"); const speak = chance(r, 0.25); a.interpreter = pick(speak ? "yes" : "no"); if (speak) a.language = { fields: { language: one(r, ["Spanish", "Vietnamese", "Arabic"]) } };
  a.coverMe = pick(one(r, ["male", "female"])); if (!protectedAddress) a.coverMeTexts = pick(one(r, ["yes", "no"])); const work = () => ({ fields: { name: `${one(r, last)} Supply`, street: `${int(r, 1, 999)} Sample Road`, city: one(r, towns), phone: phone(r), fax: "" } });
  a.coverMeWork = work(); a.coverSpouse = pick(one(r, ["male", "female"])); a.coverSpouseContact = { fields: { street: "", city: "", phone: phone(r), email: "" } }; a.coverSpouseTexts = pick("leave"); a.coverSpouseWork = work();
  const looks = () => ({ fields: { height: `5 ft ${int(r, 0, 11)} in`, weight: `${int(r, 100, 250)} lb`, licence: String(int(r, 1000, 9999)) } }); a.meLooks = looks(); a.spouseLooks = looks();
  return a;
}
