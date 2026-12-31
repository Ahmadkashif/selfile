import { quotes as t } from "./court.ts";
import { lists, live } from "./fill.ts";
import { asked, isPicked, isUnknown, picked, questionById, rowsOf, written } from "./questions.ts";
import type { Answers, Finding, FormId, Quote } from "./types.ts";

export type Office = { worksheet: boolean; agreement: boolean; forms: Partial<Record<FormId, string>>; today: string };
/** A short name for a question, as the form numbers it. */
export const short: Record<string, string> = {
  children: "Children under 18", names: "Names", lawyer: "Representing", address: "Address or \"protected\"", contact: "Address and phone", email: "Email", me: "Section 1, about me", spouse: "Section 2, about my spouse", marriage: "Section 3, date and place", covenant: "Section 3, covenant marriage", broken: "Section 3, broken beyond repair", conciliation: "Section 3, Conciliation Services", venue: "Section 4, venue", ninety: "Section 5, 90 days",
  property: "Section 6.a", realestate: "6.a, real estate", furniture: "6.a, furniture and appliances", furnishings: "6.a, furnishings", others: "6.a, other items", pensions: "6.a, pension and retirement", vehicles: "6.a, motor vehicles", separate: "Section 6.b", separateList: "6.b, the list", debts: "Section 7.a", debtList: "7.a, the list", separateDebts: "Section 7.b", separateDebtList: "7.b, the list", taxAfter: "Section 8, after the decree", taxBefore: "Section 8, previous years",
  support: "Section 9", supportWho: "Section 9, which party", supportWhy: "Section 9, the reasons", pregnancy: "Section 10", baby: "Section 10, due date", parents: "Section 10, parents", agreement: "Section 11", askDissolve: "Request A", askName: "Request B", askNameWords: "Request B, the names", askSupport: "Request C", askSupportWho: "Request C, who pays", askSupportSum: "Request C, amount and time", askProperty: "Request D", askDebts: "Request E", apart: "Request E, date of separation", askSeparate: "Request F", askOther: "Request G", askOtherWords: "Request G, the words",
  caseType: "Cover sheet, type of case", interpreter: "Cover sheet, interpreter", language: "Cover sheet, language", coverMe: "Gender, Party A", coverMeTexts: "Cover sheet, texts to Party A", coverMeWork: "Cover sheet, work of Party A", coverSpouse: "Gender, Party B", coverSpouseContact: "Cover sheet, contact for Party B", coverSpouseTexts: "Cover sheet, texts to Party B", coverSpouseWork: "Cover sheet, work of Party B", meLooks: "Injunction, Party A", spouseLooks: "Injunction, Party B",
};
const must: Record<string, string[]> = { names: ["me", "spouse"], contact: ["street", "city", "phone"], marriage: ["date", "place"], baby: ["date"], language: ["language"], askSupportSum: ["amount"], apart: ["date"], askOtherWords: ["words"], me: ["born", "job"] };
const mayBeEmpty = new Set(["email", "coverMeWork", "coverSpouseContact", "coverSpouseWork", "meLooks", "spouseLooks", "askNameWords", "askSupportSum"]);

/** What is open, what the court's papers say is not met, and which answers need reading together. It states what is so. It never says which box. */
export function check(given: Answers, office: Office): Finding[] {
  const a = live(given), out: Finding[] = [], is = (q: string, ...ids: string[]) => isPicked(a, q, ...ids);
  const add = (id: string, kind: Finding["kind"], says: string, q: string[], quote?: Quote, form?: FormId) => out.push({ id, kind, says, q, quote, form: form ?? questionById.get(q[0])?.form });

  for (const q of asked(a)) {
    const x = a[q.id];
    if (!x) add(`open:${q.id}`, "open", `${short[q.id]}: not answered yet.`, [q.id]);
    else if (isUnknown(x)) add(`open:${q.id}`, "open", `${short[q.id]}: the customer said "I don't know". Nothing is written for it.`, [q.id]);
    else if (q.kind === "fields") {
      const w = written(a, q.id), empty = q.fields.filter((f) => !w[f.id]?.trim() && !(["years", "months"].includes(f.id) && (w.years || w.months)));
      const need = empty.filter((f) => must[q.id]?.includes(f.id)), rest = empty.filter((f) => !need.includes(f));
      if (need.length) add(`need:${q.id}`, "open", `${short[q.id]}: still empty: ${need.map((f) => f.words.en).join(", ")}.`, [q.id]);
      if (rest.length && !mayBeEmpty.has(q.id)) add(`empty:${q.id}`, "read", `${short[q.id]}: left empty: ${rest.map((f) => f.words.en).join(", ")}.`, [q.id]);
    }
  }
  if (is("children", "leave")) add("children", "form", "The customer said there is a child under 18 in common. This petition is for a divorce without minor children. These papers are not made for this case.", ["children"], t.onlyIf);
  for (const [q, what] of [["covenant", "about a covenant marriage"], ["broken", "\"broken beyond repair\""], ["conciliation", "about Conciliation Services"]]) if (is(q, "leave")) add(q, "form", `The box ${what} in section 3 is empty.`, [q], t.mustBeTrue);
  if (is("venue", "leave")) add("venue", "form", "The box in section 4, venue, is empty.", ["venue"], t.venue);
  if (is("ninety", "none")) add("ninety", "form", "Both boxes in section 5 are empty.", ["ninety"], t.ninety);
  for (const [who, q, name] of [["me", "me", "Section 1"], ["spouse", "spouse", "Section 2"]] as const) {
    const w = written(a, q), n = Number(w.years || 0) * 12 + Number(w.months || 0);
    if (is("ninety", who) && (w.years || w.months) && n < 3) add(`ninety:${who}`, "form", `Section 5 says at least 90 days in Arizona for ${who === "me" ? "\"I\"" : "\"my spouse\""}. ${name} says ${n} ${n === 1 ? "month" : "months"}.`, ["ninety", q], t.ninety);
  }

  if (is("property", "leave")) add("property", "form", "Both boxes in section 6.a are empty.", ["property"], t.oneBox);
  if (is("debts", "leave")) add("debts", "form", "Both boxes in section 7.a are empty.", ["debts"], t.oneBox);
  const inA = ["realestate", "furniture", "furnishings", "others", "pensions", "vehicles"];
  if (is("property", "did") && inA.every((q) => a[q] && !isUnknown(a[q]) && !rowsOf(a, q).length)) add("property:none", "read", "Section 6.a says there is community property to divide. No item is listed.", ["property", ...inA]);
  if (is("debts", "did") && a.debtList && !isUnknown(a.debtList) && !rowsOf(a, "debtList").length) add("debts:none", "read", "Section 7.a says there are community debts to divide. No debt is listed.", ["debts", "debtList"]);
  for (const q of Object.keys(lists)) {
    const rows = rowsOf(a, q), x = questionById.get(q); if (!x || x.kind !== "list" || !rows.length) continue;
    if (rows.length > x.lines) add(`lines:${q}`, "form", `${short[q]}: the form has ${x.lines} lines and the customer listed ${rows.length}. Not on the form: ${rows.slice(x.lines).map((r) => `"${r.what}"`).join(", ")}. The court's instructions don't say where to put the rest.`, [q]);
    const ask = q === "separateList" ? t.who : undefined, on = rows.slice(0, x.lines), name = (l: typeof rows) => l.map((r) => `"${r.what || "no name"}"`).join(", ");
    const noWho = on.filter((r) => !r.who), both = on.filter((r) => r.who === "both"), noValue = on.filter((r) => !r.value.trim());
    if (noWho.length) add(`who:${q}`, ask ? "form" : "read", `${short[q]}: neither party's box is ticked for ${name(noWho)}.`, [q], ask);
    if (both.length) add(`both:${q}`, "read", `${short[q]}: both parties' boxes are ticked for ${name(both)}. The court's instructions don't say what two ticks mean.`, [q]);
    if (noValue.length) add(`value:${q}`, ask ? "form" : "read", `${short[q]}: no ${x.list === "debt" ? "amount owed" : "value"} for ${name(noValue)}.`, [q], ask);
  }
  if (rowsOf(a, "pensions").length) add("pension", "form", "A pension or retirement plan is listed.", ["pensions"], t.pension);

  if (is("separate", "meNone") && is("separate", "meSome")) add("separate:me", "read", "Section 6.b says both that Party A has separate property and that Party A has none.", ["separate"], t.allBoxes);
  if (is("separate", "spouseNone") && is("separate", "spouseSome")) add("separate:spouse", "read", "Section 6.b says both that Party B has separate property and that Party B has none.", ["separate"], t.allBoxes);
  if (is("separate", "leave")) add("separate", "form", "Every box in section 6.b is empty.", ["separate"], t.allBoxes);
  if (is("separate", "meSome", "spouseSome") && a.separateList && !isUnknown(a.separateList) && !rowsOf(a, "separateList").length) add("separate:none", "form", "Section 6.b says there is separate property \"as described below\". Nothing is described.", ["separate", "separateList"], t.who);
  if (is("separateDebts", "none") && is("separateDebts", "meSome", "spouseSome")) add("sepdebt:both", "read", "Section 7.b says both that there are debts from before the marriage and that there are none.", ["separateDebts"], t.allBoxes);
  if (is("separateDebts", "leave")) add("sepdebt", "form", "Every box in section 7.b is empty.", ["separateDebts"], t.allBoxes);
  if (is("separateDebts", "meSome", "spouseSome") && a.separateDebtList && !isUnknown(a.separateDebtList) && !rowsOf(a, "separateDebtList").length) add("sepdebt:none", "read", "Section 7.b says there are debts \"as described below\". Nothing is described.", ["separateDebts", "separateDebtList"]);

  if (is("support", "leave")) add("support", "form", "Both boxes in section 9 are empty.", ["support"], t.supportBox);
  if (is("supportWho", "leave")) add("support:who", "form", "Section 9 says a party is entitled to support. Neither party's box is ticked.", ["support", "supportWho"], t.supportBox);
  if (is("supportWhy", "leave")) add("support:why", "form", "Section 9 says a party is entitled to support. No reason is ticked.", ["support", "supportWhy"], t.reasons);
  if ((is("support", "entitled") || is("askSupport", "tick")) && !office.worksheet) add("worksheet", "form", "These papers ask for spousal maintenance. The Spousal Maintenance Worksheet is not with them.", [is("askSupport", "tick") ? "askSupport" : "support"], t.worksheet);
  if (is("support", "neither") && is("askSupport", "tick")) add("support:c1", "read", "Section 9 says neither party is entitled to support. Request C asks the court to order it.", ["support", "askSupport"]);
  if (is("support", "entitled") && is("askSupport", "leave")) add("support:c2", "read", "Section 9 says a party is entitled to support. Request C, which asks the court to order it, is empty.", ["support", "askSupport"]);
  for (const p of ["a", "b"]) if (is("supportWho", p) && is("askSupportWho", p)) add("support:c3", "read", `Section 9 says Party ${p.toUpperCase()} is entitled to support. Request C says Party ${p.toUpperCase()} pays it.`, ["supportWho", "askSupportWho"]);
  if (is("askSupportWho", "leave")) add("support:c4", "read", "Request C asks for support. Neither party's box is ticked as the one who pays.", ["askSupport", "askSupportWho"]);

  for (const [p, no, yes] of [["A", "aNot", "aIs"], ["B", "bNot", "bIs"]]) if (is("pregnancy", no) && is("pregnancy", yes)) add(`preg:${p}`, "read", `Section 10 says both that Party ${p} is pregnant and that Party ${p} is not.`, ["pregnancy"]);
  if (is("pregnancy", "leave")) add("preg", "read", "Every box in section 10 is empty.", ["pregnancy"]);
  if (is("parents", "leave")) add("preg:parents", "form", "Section 10 says a party is pregnant. The boxes about the parents are empty.", ["pregnancy", "parents"], t.parents);
  if (is("parents", "both") && is("parents", "aNot", "bNot")) add("preg:both", "form", "Section 10 has more than one box ticked about the parents.", ["parents"], t.parents);
  if (is("agreement", "leave")) add("agreement", "read", "Both boxes in section 11 are empty.", ["agreement"], t.agreement);
  if (is("agreement", "have") && !office.agreement) add("agreement:copy", "form", "Section 11 says a copy of the written agreement is attached. It is not with these papers.", ["agreement"], t.attached);

  if (is("askDissolve", "leave")) add("askDissolve", "read", "Request A, which asks the court to end the marriage, is empty.", ["askDissolve"]);
  if (is("property", "did") && is("askProperty", "leave")) add("askProperty", "read", "Section 6.a lists community property. Request D, which asks for it to be divided, is empty.", ["property", "askProperty"]);
  if (is("debts", "did") && is("askDebts", "leave")) add("askDebts", "read", "Section 7.a lists community debts. Request E, which asks for them to be paid, is empty.", ["debts", "askDebts"]);
  const n = written(a, "askNameWords"); if (is("askName", "tick") && a.askNameWords && !isUnknown(a.askNameWords) && !(n.first2 && n.last2)) add("askName", "read", "Request B is filled in, but the first or last name to go back to is empty.", ["askNameWords"], t.names);

  if (is("lawyer", "attorney")) add("lawyer", "read", "The customer says a lawyer represents them. This program is for people without a lawyer and does not fill in the Lawyer's Bar Number.", ["lawyer"], t.self);
  if (is("lawyer", "leave")) add("lawyer", "form", "The \"Representing\" boxes are empty.", ["lawyer"], t.self);
  const type = picked(a, "caseType")[0]; if (type && type !== "divorce") add("caseType", "form", type === "leave" ? "No type of case is marked on the cover sheet." : "The type of case marked on the cover sheet is not the one the court's instructions name for these papers.", ["caseType"], t.oneCase);
  if (is("interpreter", "leave")) add("interpreter", "form", "Neither interpreter box is marked on the cover sheet.", ["interpreter"], t.interpreter);
  const looks = written(a, "spouseLooks"); if (a.spouseLooks && !isUnknown(a.spouseLooks) && !Object.values(looks).some((v) => v.trim())) add("describe", "form", "The description of the other party on the Preliminary Injunction is empty.", ["spouseLooks"], t.describe);

  if (is("address", "protected")) {
    add("protected", "form", "The word \"protected\" is written in place of the address and phone number. The court's Request for Protected Address is a separate paper and is not one of these.", ["address"], t.protect);
    const still = [written(a, "email").email && "the email address", rowsOf(a, "realestate").length && "the address of the real estate in 6.a", Object.values(written(a, "me")).some(Boolean) && "date of birth and job title", ].filter(Boolean);
    if (still.length) add("protected:shows", "read", `The papers that go to the other person still show: ${still.join(", ")}. Read them with the customer before you print.`, ["address", "email"]);
  }
  const day = written(a, "marriage").date; if (day && day > office.today) add("marriage:date", "read", "The date of marriage is in the future.", ["marriage"]);
  const due = written(a, "baby").date; if (due && due < office.today) add("baby:date", "read", "The date the baby is due has passed.", ["baby"]);
  const apart = written(a, "apart").date; if (apart && ((day && apart < day) || apart > office.today)) add("apart:date", "read", `The date of separation is ${apart > office.today ? "in the future" : "before the date of marriage"}.`, ["apart", "marriage"]);
  const order = { open: 0, form: 1, read: 2, office: 3 };
  return out.sort((x, y) => order[x.kind] - order[y.kind]);
}
