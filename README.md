# Selfile

**No lawyer and no working document preparer has checked this program.** We haven't read the Arizona code on legal document preparers either, so nothing here claims to follow it. It is not legal advice, and it is no part of any court.

For legal document preparers in Maricopa County, Arizona, who fill in divorce papers for people without a lawyer. They may not tell a customer which box to choose. Selfile asks the questions on the court's own forms, shows the court's own lines beside each one, and fills in the six papers from the answers. Behind every box it keeps a line: what was asked, what the choices were, which one the customer took, when, and who was at the keyboard.

![A filled practice petition, and the line of the record behind one box](docs/screenshots/main.png)

It never says which box to choose. Every choice starts empty, "I don't know" is always there, and there is no AI in it. All customers in it are made up.

## What it covers

| | Covered | Left out |
|---|---|---|
| Case | Divorce without children under 18 | Children, covenant marriage, legal separation, bankruptcy |
| Court | Superior Court in Maricopa County, Arizona | Every other court |
| Papers | Cover sheet, summons, injunction, petition, health insurance notice, creditors notice | Default papers, the decree, working out support |
| Languages | English, or English with Spanish under it. Our own Spanish sentences are marked as unchecked | Others |

**The court's blank forms are not in this folder.** Each office downloads them from the court and adds them once. Selfile knows a form by an exact match of the file. If the court has changed one, it says so and writes nothing on it. The sample and the tests use short practice forms that we drew, marked on every page.

**The customer's link.** Some people who file for divorce are in danger from the other person. Until a code is typed, the page, its address, its title and its email hold no name and no word about a divorce. The link expires, and the office can stop it at once. The customer's browser and inbox still remember the website's address, so choose a plain one.

## Run it

```sh
npm ci
npm run dev          # http://127.0.0.1:5219
```

or `docker compose up --build`. The home page opens three sample jobs with no account. `npm run seed` makes a sample workspace you can sign in to and prints its sign-in. Nothing in `.env.example` is needed on your own computer.

| Command | Does |
|---|---|
| `npm test` | Unit and API tests |
| `npm run test:e2e` | Whole journeys in a browser, at 1280 and 360 px, with axe on every page. First time: `npx playwright install chromium`, or set `PW_CHANNEL=chrome` to use your own Chrome |
| `npm run bench` | Fills papers for 200 made-up customers, reads them back, plants faults, and writes `docs/BENCHMARK.md` |
| `COURT_FORMS=/folder npm run paper:court` | Compares two customers worked out by hand with the court's own PDFs, which you put in that folder |
| `COURT_FORMS=/folder npm run quotes:court` | Checks that every line of the court's we quote is in the court's documents |
| `npm run outbox` | Shows emails that were kept because no email account is set |
| `npm run backup` | Copies the database and files safely while running |

## How well it works

| | Selfile | Typing in the court's PDF |
|---|---:|---:|
| Two customers worked out by hand, on the court's own six PDFs: fields as they should be | 726 of 726 | |
| 200 made-up customers, on the court's own six PDFs: answers read back the same | 9,685 of 9,685 | |
| Faults we planted, named | 5,845 of 5,845 | 0 |
| Untrue notes on 200 good sets | 0 | 0 |

**Read that with care.** The customers are made up and the faults are ours, in 37 kinds. We have no papers that a real court turned away. The notes were written with the same faults in mind, so the test shows that they work. It doesn't show how many other mistakes exist. The court's PDFs check nothing themselves: none of the 363 fields is required or compared with another. The full account: [docs/BENCHMARK.md](docs/BENCHMARK.md). The cases by hand: [docs/PAPER-CASES.md](docs/PAPER-CASES.md).

## How it is built

- `src/engine` is plain TypeScript with no framework. `questions.ts` holds each question in the form's words, `court.ts` the court's lines and where they come from, `fill.ts` turns answers into marks, `checks.ts` writes the notes, `record.ts` makes the lines, and `editions` holds the forms we know.
- `src/product` writes the PDFs, reads each one back before anyone gets it, and keeps the jobs.
- `src/server` is account, workspace and file code. `src/app` and `src/client` are the pages.
- Data is one SQLite file and a folder, both in `DATA_DIR`. Each line of a record is sealed with the one before it, so a line changed in the database is found and named. Someone who can rewrite the whole database could still rebuild the seals.

To restore a backup, stop the app, put the backup's files into `DATA_DIR`, and start it.

**When the court brings out a new form,** save it, run `COURT_FORMS=/folder node tools/editions.ts`, look at what moved, work a customer out on paper again, and run `paper:court` and `quotes:court`.

`src/app/privacy/page.tsx` and `src/app/terms/page.tsx` are drafts and **need a lawyer's review before launch**. What it is for and what it leaves out: [docs/PRODUCT.md](docs/PRODUCT.md). Data and font licenses: [DATA_LICENSES.md](DATA_LICENSES.md).

## Licence

Copyright (c) 2026 Ahmad Kashif. AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.
