/** Made-up customers. Nobody here is real. The tests, the sample workspace and the website use them. */
import type { Answers } from "../engine/types.ts";

const pick = (...picks: string[]) => ({ picks });
export const marisolAnswers: Answers = {
  children: pick("tick"), names: { fields: { me: "Marisol J. Tavener", spouse: "Corwin Tavener" } }, lawyer: pick("self"), address: pick("write"),
  contact: { fields: { street: "1820 W Sample Lane", city: "Phoenix, AZ 85007", phone: "602-555-0142" } }, email: { fields: { email: "marisol@example.com" } },
  me: { fields: { born: "1981-04-17", job: "Dental hygienist", years: "11", months: "4" } }, spouse: { fields: { address: "77 N Example Drive, Mesa, AZ 85201", born: "1979-09-02", job: "Electrician", years: "11", months: "4" } },
  marriage: { fields: { date: "2008-06-14", place: "Tucson, Arizona" } }, covenant: pick("tick"), broken: pick("tick"), conciliation: pick("tick"), venue: pick("tick"), ninety: pick("me", "spouse"),
  property: pick("did"), realestate: { rows: [] },
  furniture: { rows: [{ what: "Bedroom set", who: "a", value: "900" }, { what: "Washer and dryer", who: "b", value: "450" }] }, furnishings: { rows: [] }, others: { rows: [{ what: "Canoe", who: "b", value: "300" }] },
  pensions: { rows: [{ what: "401K, Sample Dental", who: "a", value: "18200" }] }, vehicles: { rows: [{ what: "Subaru", year: "2017", model: "Outback", vin: "SAMPLE00000000017", lien: "None", who: "a", value: "9500" }] },
  separate: pick("spouseNone", "meSome"), separateList: { rows: [{ what: "Grandmother's piano", who: "a", value: "1200" }] },
  debts: pick("did"), debtList: { rows: [{ what: "Store card", who: "b", value: "640" }, { what: "Car loan", who: "a", value: "2100" }] }, separateDebts: pick("none"),
  taxAfter: pick("tick"), taxBefore: pick("joint"), support: pick("neither"), pregnancy: pick("aNot", "bNot"), agreement: pick("not"),
  askDissolve: pick("tick"), askName: pick("tick"), askNameWords: { fields: { first: "Marisol", middle: "Jean", last: "Tavener", first2: "Marisol", middle2: "Jean", last2: "Quell" } },
  askSupport: pick("leave"), askProperty: pick("tick"), askDebts: pick("tick"), apart: { fields: { date: "2026-03-01" } }, askSeparate: pick("tick"), askOther: pick("leave"),
  coverMe: pick("female"), coverMeTexts: pick("yes"), coverMeWork: { fields: { name: "Sample Dental", street: "5 Main Street", city: "Phoenix, AZ 85003", phone: "602-555-0100", fax: "" } },
  coverSpouse: pick("male"), interpreter: pick("no"), caseType: pick("divorce"), meLooks: { fields: { height: "", weight: "", licence: "" } },
  spouseLooks: { fields: { height: "5 ft 10 in", weight: "180 lb", licence: "4471" } }, coverSpouseContact: { fields: { phone: "", email: "" } }, coverSpouseTexts: pick("leave"), coverSpouseWork: { fields: { name: "", street: "", city: "", phone: "", fax: "" } },
};

export const oseiAnswers: Answers = {
  children: pick("tick"), names: { fields: { me: "Osei Lindqvist", spouse: "Tamsin Lindqvist" } }, lawyer: pick("self"), address: pick("protected"), email: { fields: { email: "" } },
  covenant: pick("tick"), broken: pick("tick"), conciliation: pick("tick"), venue: pick("tick"), ninety: pick("spouse"), property: pick("not"),
  separate: pick("meNone", "spouseSome"), separateList: { rows: [{ what: "Cabin in Greer", who: "b", value: "88000" }] }, debts: pick("not"),
  separateDebts: pick("meSome", "spouseSome"), separateDebtList: { rows: [{ what: "Student loan", who: "a", value: "7400" }, { what: "Cabin loan", who: "b", value: "31000" }] },
  taxAfter: pick("tick"), taxBefore: pick("separate"), support: pick("entitled"), supportWho: pick("a"), supportWhy: pick("property", "earning"),
  pregnancy: pick("bIs"), baby: { fields: { date: "2027-05-20" } }, parents: pick("both"), agreement: pick("have"),
  askSupport: pick("tick"), askSupportWho: pick("b"), askSupportSum: { fields: { amount: "650", months: "24" } }, askOther: pick("tick"), askOtherWords: { fields: { words: "Please send notices by mail." } },
  interpreter: pick("yes"), language: { fields: { language: "Twi" } }, caseType: pick("divorce"),
};

/** A job with things that don't fit together, so the notes have something to say. */
export const idaAnswers: Answers = {
  ...marisolAnswers,
  names: { fields: { me: "Ida Brandvold", spouse: "Anselm Brandvold" } }, contact: { fields: { street: "9 Placeholder Court, Unit 4", city: "Glendale, AZ 85301", phone: "602-555-0177" } }, email: { fields: { email: "" } },
  me: { fields: { born: "1990-02-11", job: "Line cook", years: "0", months: "2" } }, spouse: { fields: { address: "9 Placeholder Court, Unit 4, Glendale, AZ 85301", born: "1988-07-30", job: "Roofer", years: "6", months: "0" } },
  marriage: { fields: { date: "2019-10-05", place: "Las Cruces, New Mexico" } }, conciliation: pick("leave"),
  furniture: { rows: [["Sofa", "a", "300"], ["Bed", "a", "250"], ["Dresser", "b", "80"], ["Kitchen table", "b", "120"], ["Refrigerator", "a", "400"], ["Washer", "a", "220"], ["Bunk bed", "b", "90"]].map(([what, who, value]) => ({ what, who: who as "a" | "b", value })) }, others: { rows: [] }, pensions: { rows: [] },
  vehicles: { rows: [{ what: "Ford", year: "2012", model: "Ranger", vin: "SAMPLE00000000012", lien: "Sample Credit Union", who: "both", value: "4000" }] },
  separate: pick("meNone", "spouseNone"), separateList: undefined, support: pick("neither"), askSupport: pick("tick"), askSupportWho: pick("b"), askSupportSum: { unknown: true }, askName: pick("leave"), askNameWords: undefined, askDebts: pick("leave"), apart: undefined,
  coverMeWork: { fields: { name: "Sample Diner", street: "", city: "", phone: "", fax: "" } }, spouseLooks: { fields: { height: "", weight: "", licence: "" } },
};
