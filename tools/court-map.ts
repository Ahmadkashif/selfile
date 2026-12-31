/**
 * Which field in the court's PDF belongs to which part of the form.
 * The names are the ones hidden in the court's files. Some are misleading: on the petition "Party A_12" is the
 * box for Party B, and "Self without a Lawyer OR" is the box for a lawyer. Each was matched by its place on the page.
 */
import type { FormId } from "../src/engine/types.ts";
type Map = { file: string; slots: Record<string, string>; empty: Record<string, string> };
const x = (names: Record<string, string>, tail: string) => Object.fromEntries(Object.entries(names).map(([k, v]) => [k, `${v} ${tail}`]));

const head = { "head.name": "Person Filing", "head.street": "Address if not protected", "head.city": "City State Zip Code", "head.phone": "Telephone", "head.email": "Email Address" };
const shifted = { slots: { ...head, "head.self": "Representing", "head.attorney": "Self without a Lawyer OR", a: "Name of PetitionerParty A", b: "Name of RespondentParty B" }, empty: { atlas: "ATLAS Number", bar: "Lawyers Bar Number", petitioner: "Attorney for", respondent: "Petitioner OR", case: "Case Number" } };
const straight = { slots: { ...head, "head.self": "Self without a Lawyer", "head.attorney": "Attorney for" }, empty: { bar: "Lawyers Bar Number", petitioner: "Petitioner", respondent: "Respondent" } };

const rows = (slot: string, n: number, what: (i: number) => string, a: (i: number) => string, b: (i: number) => string, value: (i: number) => string) =>
  Object.fromEntries(Array.from({ length: n }, (_, k) => k + 1).flatMap((i) => [[`${slot}.${i}.what`, what(i)], [`${slot}.${i}.a`, a(i)], [`${slot}.${i}.b`, b(i)], [`${slot}.${i}.value`, value(i)]]));
const nth = (i: number, tail: string) => (tail ? `${i}_${tail}` : `${i}`);

const petition = x({
  "me.name": "Name", "me.address": "Address", "me.born": "Date of Birth", "me.job": "Job Title", "me.lived": "Starting with today number of monthsyears in a row you have lived in Arizona",
  "sp.name": "Name_2", "sp.address": "Address_2", "sp.born": "Date of Birth_2", "sp.job": "Job Title_2", "sp.lived": "Starting with today number of monthsyears in a row your spouse has lived in Arizona",
  "marriage.date": "INFORMATION ABOUT MY MARRIAGE", "marriage.place": "City and state or country where we were married",
  covenant: "We do not have a covenant marriage", broken: "Our marriage is broken", conciliation: "Conciliation Services would not work", venue: "This is the proper court",
  "ninety.me": "I have lived in AZ for 90 days", "ninety.spouse": "My spouse lived in AZ for 90 days", "property.not": "No community property", "property.did": "Did acquire community property",
  "land.1.on": "Real estate located", "land.1.what": "Real estate located at", "land.1.a": "A real estate", "land.1.b": "B real estate", "land.1.value": "Value", "land.1.legal.1": "undefined_5", "land.1.legal.2": "Legal Description 1", "land.1.legal.3": "Legal Description 2",
  "land.2.on": "Real estate 2 located at", "land.2.what": "Real estate located at_2", "land.2.a": "Party A real estate", "land.2.b": "Party B real estate", "land.2.value": "undefined_7", "land.2.legal.1": "Legal Description 1_2", "land.2.legal.2": "Legal Description 2_2", "land.2.legal.3": "Legal Description 3",
  "furniture.on": "Household furniture", ...rows("furniture", 6, (i) => nth(i, ""), (i) => `A furniture ${i}`, (i) => `B furniture ${i}`, (i) => `undefined_${39 + i}`),
  "furnishings.on": "Household furnishings", ...rows("furnishings", 5, (i) => nth(i, "2"), (i) => `A${i}`, (i) => `B${i}`, (i) => `undefined_${45 + i}`),
  "others.on": "Other items", ...rows("others", 4, (i) => nth(i, "3"), (i) => `Party A${i}`, (i) => `Party B${i}`, (i) => `undefined_${50 + i}`),
  "pensions.on": "Pension retirement", ...rows("pensions", 3, (i) => nth(i, "4"), (i) => `A pension ${i}`, (i) => `B pension ${i}`, (i) => `undefined_${54 + i}`),
  "vehicles.on": "Motor vehicles",
  "vehicles.1.what": "Make", "vehicles.1.year": "Year", "vehicles.1.model": "Model", "vehicles.1.vin": "VIN", "vehicles.1.lien": "Lien Holder", "vehicles.1.a": "A motor vehicles 1", "vehicles.1.b": "B motor vehicles 1", "vehicles.1.value": "undefined_59",
  "vehicles.2.what": "Make_2", "vehicles.2.year": "Year_2", "vehicles.2.model": "Model_2", "vehicles.2.vin": "VIN_2", "vehicles.2.lien": "Lien Holder_2", "vehicles.2.a": "A motor vehicles 2", "vehicles.2.b": "B motor vehicles 2", "vehicles.2.value": "undefined_60",
  "separate.meNone": "I do not have property", "separate.spouseNone": "Party B does not have any property", "separate.meSome": "I have property or separate property", "separate.spouseSome": "Party B has property or separate property",
  ...rows("sep", 3, (i) => `Description of Separate Property ${i}`, (i) => `A SP ${i}`, (i) => `B SP ${i}`, (i) => `undefined_${61 + 3 * i}`),
  "debts.not": "No community debts", "debts.did": "Did incur community debts",
  ...rows("debt", 5, (i) => `Description of Debt ${i}`, (i) => `A debt ${i}`, (i) => `B debt ${i}`, (i) => `undefined_${69 + 3 * i}`),
  "separateDebts.none": "Do not have any debt or separate debt", "separateDebts.meSome": "I have debt or separate debt", "separateDebts.spouseSome": "Party B has debt or separate debt",
  ...rows("sepdebt", 3, (i) => `Description of Debt ${i}_2`, (i) => `A sep debt ${i}`, (i) => `B sep debt ${i}`, (i) => `undefined_${84 + 3 * i}`),
  "tax.after": "File separate federal and state tax returns", "tax.before": "For previous years", "tax.separate": "The parties will file separate federal and state income tax returns For previous",
  "support.neither": "Neither party entitled to spousal support", "support.entitled": "Party A or B entitled to spousal support", "support.a": "Party A spousal support", "support.b": "Party B_12",
  "support.property": "Lacks sufficient property", "support.earning": "Lacks earning ability", "support.child": "Is the parent of a child", "support.gave": "Has made significant financial or other contribution", "support.long": "Had marriage of long duration",
  "preg.aNot": "Party A not pregnant", "preg.bNot": "Party B IS NOT pregnant OR", "preg.aIs": "Party A is pregnant", "preg.bIs": "Party B IS pregnant", "preg.due": "The baby is due on", "preg.both": "Party A and Party B ARE the parents of the child OR", "preg.pA": "Party A or", "preg.pB": "Party B IS NOT the parent of the child",
  "agree.have": "Party A and B have a written agreement", "agree.not": "Party A and B do not have agreement",
  "ask.dissolve": "Dissolve our marriage", "name.first": "Married name first", "name.middle": "Married name middle", "name.last": "Married name last", "name.first2": "Restore name first", "name.middle2": "Restore name middle", "name.last2": "Restore name last",
  "ask.support": "Order spousal support to", "ask.support.a": "Order spousal maintenancesupport to be paid by", "ask.support.b": "Party A_12", "ask.support.amount": "the Support Payment Clearinghouse in the amount of", "ask.support.months": "period of",
  "ask.property": "Make fair division", "ask.debts": "Order each party to pay community debts", "ask.apart": "the parties separation on", "ask.separate": "SEPARATE PROPERTY and SEPARATE DEBT",
  ...Object.fromEntries([1, 2, 3, 4].map((i) => [`ask.other.${i}`, `OTHER ORDERS I AM REQUESTING Explain request here ${i}`])),
}, "DRDA10f");

const A = "DRSDS10f-A", N = "DRSDS10f_An", NN = "DRSDS10f_Ann";
export const courtMap: Record<FormId, Map> = {
  petition: { file: "drda10fz.pdf", slots: { ...shifted.slots, ...petition, "tax.joint": "The parties will file joint federal and state income tax returns For previousDRDA10f" }, empty: shifted.empty },
  cover: {
    file: "drsds10f-annz.pdf", empty: { ...straight.empty, atlas: "ATLAS No", case: "Case Number", ssn: `Date of Birth MonthDayYear 2 ${N}` },
    slots: {
      ...straight.slots, a: "Petitioner  Party A", b: "Respondent  Party B", ...x({ "me.male": "PetitionerGenderMale", "me.female": "PetitionerGenderFemale", "sp.male": "RespondentGenderMale", "sp.female": "RespondentGenderFemale" }, A),
      ...x({ "me.born": "Date of Birth MonthDayYear 1", "sp.born": "undefined_2", "me.street": "IF REQUESTING ADDRESS PROTECTION 1", "sp.street": "1", "me.city": "IF REQUESTING ADDRESS PROTECTION 2", "sp.city": "2", "me.phone": "IF REQUESTING ADDRESS PROTECTION 3" }, N), 
      ...x({ "sp.phone": "3", "me.texts.yes": "Yes", "me.texts.no": "No texts", "sp.texts.yes": "Yes_2", "sp.texts.no": "No texts_2", "me.email": "contact phone number above 2", "sp.email": "2_2", "me.work.name": "contact phone number above 3", "sp.work.name": "3_2", "me.work.street": "contact phone number above 4", "sp.work.street": "4", "me.work.city": "Employer City State Zip Code", "sp.work.city": "5", "me.work.phone": "Employer Telephone Number 1", "sp.work.phone": "6", "me.work.fax": "Employer Telephone Number 2", "sp.work.fax": "7", "type.divorce": "Dissolution Divorce", "type.annulment": "Annulment", "type.other": "Other", "type.separation": "Legal Separation", "type.protection": "Order Protection", language: "What language", "interpreter.no": "No", "interpreter.yes": "Yes_3" }, NN),
    },
  },
  summons: { file: "dr11fz.pdf", slots: { ...straight.slots, a: "Nameof Petitioner  Party A", b: "Name of Respondent  Party B", to: "Name of opposing party DR11f" }, empty: { ...straight.empty, atlas: "ATLAS Number", case: "Case No" } },
  injunction: {
    file: "dr14fz.pdf", empty: shifted.empty,
    slots: { ...shifted.slots, ...x({ "me.name": "Name", "me.male": "Male 1", "me.female": "Female 1", "me.height": "Height", "me.weight": "Weight", "me.licence": "Drivers License last 4 nos", "me.born": "Date of Birth", "sp.name": "Name_2", "sp.male": "Male 2", "sp.female": "Female 2", "sp.height": "Height_2", "sp.weight": "Weight_2", "sp.licence": "Drivers License last 4 nos_2", "sp.born": "Date of Birth_2" }, "DR14f") },
  },
  health: { file: "drd16fz.pdf", slots: { a: "PetitionerParty A", b: "RespondentParty B" }, empty: { case: "Case" } },
  creditors: { file: "dr16fz.pdf", slots: shifted.slots, empty: { ...shifted.empty, "sample.date": "Date DR16f", "sample.name": "Your Name DR16f" } },
};
