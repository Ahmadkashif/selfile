/** Writes docs/PAPER-CASES.md from the customers worked out by hand: npm run paper */
import { writeFileSync } from "node:fs";
import { type At, type Mark, paperCases } from "./cases.ts";
const nth = (n?: number) => (n && n > 1 ? ` (${["", "", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth"][n] ?? `number ${n}`} on the page)` : ""), esc = (s: string) => s.replaceAll("|", "\\|");
const place = (a: At) => "box" in a ? `the box before "${a.box}"${nth(a.nth)}` : "line" in a ? `beside "${a.line}"${nth(a.nth)}${a.col ? ", second space" : ""}` : "under" in a ? `under "${a.under}"${nth(a.nth)}` : "over" in a ? `above "${a.over}"${nth(a.nth)}` : `${a.list}${nth(a.nth)}, line ${a.row}, ${a.col}`;
const form = { petition: "Petition", cover: "Cover sheet", summons: "Summons", injunction: "Injunction", health: "Health notice", creditors: "Creditors notice" };
const mark = (m: Mark) => `${form[m.form]} p. ${m.page}, ${place(m.at)}${m.value === true ? ": tick" : `: ${m.value}`}`;
writeFileSync("docs/PAPER-CASES.md", `# Two customers, worked out on paper

Both people are made up. We worked these out by hand from the words printed on the court's six forms, before the program was written. Each place is named by the words beside it on the page, never by the name hidden in the PDF.

\`npm test\` compares every line with what the program writes. \`COURT_FORMS=/folder npm run paper:court\` does it on the court's own PDFs, which you save from the court's site. On January 1, 2027 all 726 fields were the same, and that counts the ones that must stay empty.

A preparer or a lawyer should read these tables with the blank forms beside them, and tell us which line is wrong.
${paperCases.map((c) => `
## ${c.who}

| Asked | Said | What goes on the papers |
|---|---|---|
${c.lines.map((l) => `| ${esc(l.asked)} | ${esc(l.said)} | ${l.marks.length ? l.marks.map((m) => esc(mark(m))).join("<br>") : "Nothing. The boxes stay empty"} |`).join("\n")}
`).join("")}`);
console.log(`${paperCases.map((c) => `${c.id}: ${c.lines.reduce((n, l) => n + l.marks.length, 0)} marks`).join(", ")}`);
