# Data and licenses

**No court form, statute or real case is kept in this folder.**

| What | Where from | Terms |
|---|---|---|
| The court's six forms | [Superior Court of Arizona in Maricopa County](https://superiorcourt.maricopa.gov/llrc/fc_drda1/). Not here. Each office downloads its own | Copyrighted. The court's page says: "Users have permission to use the files, forms, and information for any lawful purpose." It doesn't clearly say that others may hand out copies, so we don't. It also says that they "are not intended to be used to engage in the unauthorized practice of law" |
| What we keep about each form | `src/engine/editions/court.json`: its number, date, checksum, and the place and name of each field | Facts we measured ourselves |
| The court's lines beside questions | `src/engine/court.ts`: short quotations from the forms and instructions, in English and Spanish, each with its number, date and link | Quoted so that a customer can read the court's own words. Only the lines a question needs |
| Practice forms | `assets/practice`, drawn by `tools/practice.ts` | Ours. Marked "Practice form, not a court form" on every page |
| Sample customers | Made up by us | Ours |
| pdf-lib | npm. Writes the papers | MIT |
| pdf.js | npm. Shows the papers on the screen | Apache License 2.0 |
| Atkinson Hyperlegible Next | `src/fonts/atkinson-next-OFL.txt` | SIL Open Font License 1.1 |
| Courier Prime | `src/fonts/courier-prime-OFL.txt` | SIL Open Font License 1.1 |

Other code libraries and their licenses are in `package-lock.json`.
