/**
 * Two made-up customers, worked out by hand from the court's printed pages before the program was written.
 * Each answer names the box by the words printed beside it, never by the name hidden in the PDF.
 * `npm run paper` writes docs/PAPER-CASES.md from this file.
 */
import type { Answers } from "../../src/engine/types.ts";
import { marisolAnswers, oseiAnswers } from "../../src/product/made-up.ts";
export type At =
  | { box: string; nth?: number }                        // the tick box just before these printed words
  | { line: string; nth?: number; col?: 2 }                  // the writing space on the same row as these words
  | { under: string; nth?: number }                      // the writing space on the row below these words
  | { over: string; nth?: number }                       // the writing space just above these words
  | { list: string; nth?: number; row: number; col: "item" | "Party A" | "Party B" | "value" }; // a row of a list under this heading
export type Mark = { form: "petition" | "cover" | "summons" | "injunction" | "health" | "creditors"; page: number; at: At; value: true | string };
export type Line = { asked: string; said: string; ids: string[]; marks: Mark[] };
export type PaperCase = { id: string; who: string; lines: Line[]; answers: Answers };

const p = (page: number, at: At, value: true | string = true): Mark => ({ form: "petition", page, at, value });
const c = (at: At, value: true | string = true): Mark => ({ form: "cover", page: 1, at, value });
const heads = (line: string, value: string): Mark[] => (["petition", "cover", "summons", "injunction", "creditors"] as const).map((form) => ({ form, page: 1, at: { line }, value }));
/** The two names, everywhere the six forms ask for them. */
const names = (me: string, spouse: string): Mark[] => [
  ...heads("Person Filing:", me),
  ...([["petition", "Petitioner/Party A", "Respondent/Party B"], ["injunction", "Petitioner/Party A", "Respondent/Party B"], ["creditors", "Petitioner/Party A", "Respondent/Party B"], ["summons", "Petitioner / Party A", "Respondent / Party B"], ["cover", "Petitioner / Party A", "Respondent / Party B"]] as const).flatMap(([form, a, b]): Mark[] => [{ form, page: 1, at: { over: `${form === "cover" ? "" : "Name of "}${a}` }, value: me }, { form, page: 1, at: { over: `${form === "cover" ? "" : "Name of "}${b}` }, value: spouse }]),
  p(1, { line: "Name:" }, me), p(1, { line: "Name:", nth: 2 }, spouse),
  { form: "summons", page: 1, at: { line: "FROM THE STATE OF ARIZONA TO:" }, value: spouse },
  { form: "health", page: 1, at: { line: "Petitioner/Party A:" }, value: me }, { form: "health", page: 1, at: { line: "Respondent/Party B:" }, value: spouse },
  { form: "injunction", page: 3, at: { line: "Name:" }, value: me }, { form: "injunction", page: 3, at: { line: "Name:", nth: 2 }, value: spouse }];
const noLawyer = (["petition", "cover", "summons", "injunction", "creditors"] as const).map((form): Mark => ({ form, page: 1, at: { box: "Self, without a Lawyer" }, value: true }));

const mName = "Marisol J. Tavener", mSpouse = "Corwin Tavener", years = "11 years 4 months";
const marisol: PaperCase = {
  id: "marisol", who: "Marisol J. Tavener, married in 2008, wants a divorce from Corwin Tavener. No minor children. She gives her address.",
  lines: [
    { asked: "No children under 18 together", said: "True. The petition has no box for this", ids: ["children"], marks: [] },
    { asked: "Names", said: `${mName} and ${mSpouse}`, ids: ["names"], marks: names(mName, mSpouse) },
    { asked: "Who is representing you?", said: "Self, without a lawyer", ids: ["lawyer"], marks: noLawyer },
    { asked: "Your address on the court's papers", said: "Write it: 1820 W Sample Lane, Phoenix, AZ 85007, 602-555-0142", ids: ["address", "contact"], marks: [
      ...heads("Address (if not protected):", "1820 W Sample Lane"), ...heads("City, State, Zip Code:", "Phoenix, AZ 85007"), ...heads("Telephone:", "602-555-0142"),
      p(1, { line: "Address:", nth: 2 }, "1820 W Sample Lane, Phoenix, AZ 85007"), c({ line: "Mailing Address" }, "1820 W Sample Lane"), c({ line: "City, State, Zip Code", nth: 2 }, "Phoenix, AZ 85007"), c({ line: "Contact Phone" }, "602-555-0142")] },
    { asked: "Email", said: "marisol@example.com", ids: ["email"], marks: [...heads("Email Address:", "marisol@example.com"), c({ line: "Email Address", nth: 2 }, "marisol@example.com")] },
    { asked: "1. Information about me", said: "Born 04/17/1981, dental hygienist, 11 years 4 months in Arizona", ids: ["me"], marks: [
      p(1, { line: "Date of Birth:" }, "04/17/1981"), p(1, { line: "Job Title:" }, "Dental hygienist"), p(1, { under: "Starting with today, number of months/years in a row you" }, years), c({ line: "Date of Birth" }, "04/17/1981"), { form: "injunction", page: 3, at: { line: "Date of Birth:" }, value: "04/17/1981" }] },
    { asked: "2. Information about my spouse", said: "77 N Example Drive, Mesa, AZ 85201. Born 09/02/1979, electrician, 11 years 4 months in Arizona", ids: ["spouse"], marks: [
      p(1, { line: "Address:", nth: 3 }, "77 N Example Drive, Mesa, AZ 85201"), p(1, { line: "Date of Birth:", nth: 2 }, "09/02/1979"), p(1, { line: "Job Title:", nth: 2 }, "Electrician"), p(2, { under: "Starting with today, number of months/years in a row your spouse" }, years), c({ line: "Date of Birth", col: 2 }, "09/02/1979")] },
    { asked: "3. Date and place of the marriage", said: "06/14/2008 in Tucson, Arizona", ids: ["marriage"], marks: [p(2, { line: "Date of Marriage:" }, "06/14/2008"), p(2, { line: "City and state or country where we were married:" }, "Tucson, Arizona")] },
    { asked: "3. We do not have a covenant marriage", said: "True", ids: ["covenant"], marks: [p(2, { box: "We do not have a covenant marriage" })] },
    { asked: "3. Our marriage is broken beyond repair", said: "True", ids: ["broken"], marks: [p(2, { box: "Our marriage is broken beyond repair" })] },
    { asked: "3. Conciliation Services tried, or would not work", said: "True", ids: ["conciliation"], marks: [p(2, { box: "We have tried to resolve our problems" })] },
    { asked: "4. This is the proper court", said: "True", ids: ["venue"], marks: [p(2, { box: "This is the proper court" })] },
    { asked: "5. Who has lived in Arizona for 90 days", said: "Both", ids: ["ninety"], marks: [p(2, { box: "I OR" }), p(2, { box: "my spouse have lived" })] },
    { asked: "6.a. Community property", said: "We did acquire some", ids: ["property"], marks: [p(2, { box: "My spouse and I did acquire community property" })] },
    { asked: "6.a. Real estate", said: "None", ids: ["realestate"], marks: [] },
    { asked: "6.a. Household furniture and appliances", said: "Bedroom set to Party A, $900. Washer and dryer to Party B, $450", ids: ["furniture"], marks: [
      p(3, { box: "Household furniture and appliances:" }), p(3, { list: "Household furniture and appliances:", row: 1, col: "item" }, "Bedroom set"), p(3, { list: "Household furniture and appliances:", row: 1, col: "Party A" }), p(3, { list: "Household furniture and appliances:", row: 1, col: "value" }, "900"),
      p(3, { list: "Household furniture and appliances:", row: 2, col: "item" }, "Washer and dryer"), p(3, { list: "Household furniture and appliances:", row: 2, col: "Party B" }), p(3, { list: "Household furniture and appliances:", row: 2, col: "value" }, "450")] },
    { asked: "6.a. Household furnishings", said: "None", ids: ["furnishings"], marks: [] },
    { asked: "6.a. Other items", said: "Canoe to Party B, $300", ids: ["others"], marks: [p(3, { box: "Other items:" }), p(3, { list: "Other items:", row: 1, col: "item" }, "Canoe"), p(3, { list: "Other items:", row: 1, col: "Party B" }), p(3, { list: "Other items:", row: 1, col: "value" }, "300")] },
    { asked: "6.a. Pension and retirement", said: "Her 401K to Party A, $18,200", ids: ["pensions"], marks: [p(3, { box: "Pension/Retirement fund" }), p(3, { list: "Pension/Retirement fund", row: 1, col: "item" }, "401K, Sample Dental"), p(3, { list: "Pension/Retirement fund", row: 1, col: "Party A" }), p(3, { list: "Pension/Retirement fund", row: 1, col: "value" }, "18,200")] },
    { asked: "6.a. Motor vehicles", said: "2017 Subaru Outback to Party A, $9,500, no lien", ids: ["vehicles"], marks: [
      p(4, { box: "Motor vehicles:" }), p(4, { line: "Make:" }, "Subaru"), p(4, { line: "Year:" }, "2017"), p(4, { line: "Model:" }, "Outback"), p(4, { line: "VIN:" }, "SAMPLE00000000017"), p(4, { line: "Lien Holder:" }, "None"),
      p(4, { list: "Motor vehicles:", row: 1, col: "Party A" }), p(4, { list: "Motor vehicles:", row: 1, col: "value" }, "9,500")] },
    { asked: "6.b. Separate property", said: "She brought some in. Her spouse did not", ids: ["separate"], marks: [p(4, { box: "My spouse, Party B, does not have any property" }), p(4, { box: "I do have property, or separate property" })] },
    { asked: "6.b. The list", said: "Grandmother's piano to Party A, $1,200", ids: ["separateList"], marks: [p(4, { list: "Description of Separate Property", row: 1, col: "item" }, "Grandmother's piano"), p(4, { list: "Description of Separate Property", row: 1, col: "Party A" }), p(4, { list: "Description of Separate Property", row: 1, col: "value" }, "1,200")] },
    { asked: "7.a. Community debts", said: "We did incur some", ids: ["debts"], marks: [p(4, { box: "My spouse and I did incur community debts" })] },
    { asked: "7.a. The list", said: "Store card to Party B, $640. Car loan to Party A, $2,100", ids: ["debtList"], marks: [
      p(5, { list: "Description of Debt", row: 1, col: "item" }, "Store card"), p(5, { list: "Description of Debt", row: 1, col: "Party B" }), p(5, { list: "Description of Debt", row: 1, col: "value" }, "640"),
      p(5, { list: "Description of Debt", row: 2, col: "item" }, "Car loan"), p(5, { list: "Description of Debt", row: 2, col: "Party A" }), p(5, { list: "Description of Debt", row: 2, col: "value" }, "2,100")] },
    { asked: "7.b. Separate debts", said: "Neither of us had any", ids: ["separateDebts"], marks: [p(5, { box: "My spouse and I do not have any debt" })] },
    { asked: "8. Tax returns after the decree", said: "Tick it", ids: ["taxAfter"], marks: [p(5, { box: "After the Judge or Commissioner signs" })] },
    { asked: "8. Tax returns for earlier years", said: "Joint returns", ids: ["taxBefore"], marks: [p(5, { box: "For previous years" }), p(5, { box: "The parties will file joint federal" })] },
    { asked: "9. Spousal maintenance", said: "Neither party is entitled", ids: ["support"], marks: [p(6, { box: "Neither party is entitled" })] },
    { asked: "10. Pregnancy", said: "Neither is pregnant", ids: ["pregnancy"], marks: [p(6, { box: "Party A IS NOT pregnant" }), p(6, { box: "Party B IS NOT pregnant" })] },
    { asked: "11. Written agreement", said: "We do not have one", ids: ["agreement"], marks: [p(7, { box: "Party A and Party B DO NOT have a written agreement" })] },
    { asked: "A. Dissolve our marriage", said: "Tick it", ids: ["askDissolve"], marks: [p(7, { box: "Dissolve our marriage" })] },
    { asked: "B. Names", said: "Back to Marisol Jean Quell", ids: ["askName", "askNameWords"], marks: [
      p(7, { list: "B.", row: 1, col: "item" }, "Marisol"), p(7, { list: "B.", row: 1, col: "Party A" }, "Jean"), p(7, { list: "B.", row: 1, col: "Party B" }, "Tavener"),
      p(7, { list: "I want my legal name restored to:", row: 1, col: "item" }, "Marisol"), p(7, { list: "I want my legal name restored to:", row: 1, col: "Party A" }, "Jean"), p(7, { list: "I want my legal name restored to:", row: 1, col: "Party B" }, "Quell")] },
    { asked: "C. Order spousal maintenance", said: "Leave it empty", ids: ["askSupport"], marks: [] },
    { asked: "D. Divide community property", said: "Tick it", ids: ["askProperty"], marks: [p(7, { box: "Make a fair division" })] },
    { asked: "E. Community debts", said: "Tick it. Separated on 03/01/2026", ids: ["askDebts", "apart"], marks: [p(8, { box: "Order each party to pay community debts" }), p(8, { line: "the parties’ separation on" }, "03/01/2026")] },
    { asked: "F. Separate property and debt", said: "Tick it", ids: ["askSeparate"], marks: [p(8, { box: "Award each party his/her separate" })] },
    { asked: "G. Other orders", said: "Leave it empty", ids: ["askOther"], marks: [] },
    { asked: "Cover sheet, about me", said: "Female. Texts from the court: yes. Works at Sample Dental, 5 Main Street, Phoenix, AZ 85003, 602-555-0100, no fax", ids: ["coverMe", "coverMeTexts", "coverMeWork"], marks: [
      c({ box: "Female" }), { form: "injunction", page: 3, at: { box: "Female" }, value: true }, c({ box: "Yes No texts" }), c({ line: "Current Employer Name" }, "Sample Dental"), c({ line: "Employer Address" }, "5 Main Street"), c({ line: "Employer City, State, Zip Code" }, "Phoenix, AZ 85003"), c({ line: "Employer Telephone Number" }, "602-555-0100")] },
    { asked: "Cover sheet, type of case and interpreter", said: "Dissolution (Divorce). No interpreter", ids: ["caseType", "interpreter"], marks: [c({ box: "Dissolution (Divorce)" }), c({ box: "No Yes If Yes" })] },
    { asked: "Preliminary injunction, description of the other party", said: "Male, 5 ft 10, 180 lb, licence ending 4471", ids: ["spouseLooks", "coverSpouse"], marks: [
      { form: "injunction", page: 3, at: { box: "Male", nth: 2 }, value: true }, { form: "injunction", page: 3, at: { line: "Height:", nth: 2 }, value: "5 ft 10 in" }, { form: "injunction", page: 3, at: { line: "Weight:", nth: 2 }, value: "180 lb" },
      { form: "injunction", page: 3, at: { line: "Driver’s License (last 4 nos.)", nth: 2 }, value: "4471" }, { form: "injunction", page: 3, at: { line: "Date of Birth:", nth: 2 }, value: "09/02/1979" }, c({ box: "Male", nth: 2 })] },
  ],
  answers: marisolAnswers,
};

const oName = "Osei Lindqvist", oSpouse = "Tamsin Lindqvist";
const osei: PaperCase = {
  id: "osei", who: "Osei Lindqvist has asked the court to protect an address, and asks for support. Most answers are the other choice from the first case.",
  lines: [
    { asked: "No children under 18 together", said: "True. The petition has no box for this", ids: ["children"], marks: [] },
    { asked: "Names", said: `${oName} and ${oSpouse}`, ids: ["names"], marks: names(oName, oSpouse) },
    { asked: "Who is representing you?", said: "Self, without a lawyer", ids: ["lawyer"], marks: noLawyer },
    { asked: "Your address on the court's papers", said: "Write \"protected\"", ids: ["address"], marks: [
      ...heads("Address (if not protected):", "protected"), ...heads("City, State, Zip Code:", "protected"), ...heads("Telephone:", "protected"), p(1, { line: "Address:", nth: 2 }, "protected")] },
    { asked: "Email", said: "Left empty", ids: ["email"], marks: [] },
    { asked: "3. The three statements and 4. the proper court", said: "True", ids: ["covenant", "broken", "conciliation", "venue"], marks: [p(2, { box: "We do not have a covenant marriage" }), p(2, { box: "Our marriage is broken beyond repair" }), p(2, { box: "We have tried to resolve our problems" }), p(2, { box: "This is the proper court" })] },
    { asked: "5. Who has lived in Arizona for 90 days", said: "My spouse only", ids: ["ninety"], marks: [p(2, { box: "my spouse have lived" })] },
    { asked: "6.a. Community property", said: "None", ids: ["property"], marks: [p(2, { box: "My spouse and I did not acquire any community property" })] },
    { asked: "6.b. Separate property", said: "The spouse brought some in. Osei did not", ids: ["separate", "separateList"], marks: [p(4, { box: "I do not have any property" }), p(4, { box: "My spouse, Party B, does have property" }), p(4, { list: "Description of Separate Property", row: 1, col: "item" }, "Cabin in Greer"), p(4, { list: "Description of Separate Property", row: 1, col: "Party B" }), p(4, { list: "Description of Separate Property", row: 1, col: "value" }, "88,000")] },
    { asked: "7.a. Community debts", said: "None", ids: ["debts"], marks: [p(4, { box: "My spouse and I did not incur any community debts" })] },
    { asked: "7.b. Separate debts", said: "Both had some", ids: ["separateDebts", "separateDebtList"], marks: [
      p(5, { box: "I do have debt, or separate debt" }), p(5, { box: "My spouse, Party B, does have debt" }),
      p(5, { list: "Description of Debt", nth: 2, row: 1, col: "item" }, "Student loan"), p(5, { list: "Description of Debt", nth: 2, row: 1, col: "Party A" }), p(5, { list: "Description of Debt", nth: 2, row: 1, col: "value" }, "7,400"),
      p(5, { list: "Description of Debt", nth: 2, row: 2, col: "item" }, "Cabin loan"), p(5, { list: "Description of Debt", nth: 2, row: 2, col: "Party B" }), p(5, { list: "Description of Debt", nth: 2, row: 2, col: "value" }, "31,000")] },
    { asked: "8. Tax returns", said: "Tick the first. Separate returns for earlier years", ids: ["taxAfter", "taxBefore"], marks: [p(5, { box: "After the Judge or Commissioner signs" }), p(5, { box: "For previous years" }), p(6, { box: "The parties will file separate federal" })] },
    { asked: "9. Spousal maintenance", said: "Party A is entitled: lacks sufficient property, lacks earning ability", ids: ["support", "supportWho", "supportWhy"], marks: [p(6, { box: "Party A OR Party B is entitled" }), p(6, { box: "Party A, OR" }), p(6, { box: "Lacks sufficient property" }), p(6, { box: "Lacks earning ability" })] },
    { asked: "10. Pregnancy", said: "Party B is pregnant, due 05/20/2027, and both are the parents", ids: ["pregnancy", "baby", "parents"], marks: [p(6, { box: "Party B IS pregnant" }), p(6, { line: "The baby is due on" }, "05/20/2027"), p(6, { box: "Party A and Party B ARE the parents" })] },
    { asked: "11. Written agreement", said: "We have one, and a copy is attached", ids: ["agreement"], marks: [p(7, { box: "Party A and Party B have a written agreement" })] },
    { asked: "C. Order spousal maintenance", said: "Paid by Party B, $650 a month, for 24 months", ids: ["askSupport", "askSupportWho", "askSupportSum"], marks: [p(7, { box: "Order spousal maintenance/support to be paid by" }), p(7, { box: "Party B through" }), p(7, { line: "the Support Payment Clearinghouse in the amount of" }, "650"), p(7, { line: "period of" }, "24")] },
    { asked: "G. Other orders", said: "Please send notices by mail.", ids: ["askOther", "askOtherWords"], marks: [p(8, { list: "OTHER ORDERS I AM REQUESTING", row: 1, col: "item" }, "Please send notices by mail.")] },
    { asked: "Cover sheet, interpreter", said: "Yes, Twi", ids: ["interpreter", "language", "caseType"], marks: [c({ box: "Dissolution (Divorce)" }), c({ box: "Yes If Yes" }), c({ line: "What language?" }, "Twi")] },
  ],
  answers: oseiAnswers,
};
export const paperCases = [marisol, osei];
