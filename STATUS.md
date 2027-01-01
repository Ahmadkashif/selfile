# Status

Selfile, first version. Checked January 1, 2027. Port 5219.

**No lawyer and no working document preparer has checked it. The Arizona code on legal document preparers has not been read.**

## Acceptance criteria

| # | Criterion (full text in `docs/PRODUCT.md`) | State | Proof |
|---|---|---|---|
| 1 | Sign-up to three printed sets without help | Met | `tests/e2e/journey.spec.ts` answers every question at 1280 and 360 px. No preparer has tried it yet |
| 2 | Two customers worked out by hand agree on the court's own PDFs | Met | 726 of 726 fields, `npm run paper:court`. Needs the court's files, which are not here. The same two customers run on the practice forms in `npm test` |
| 3 | Nothing chosen in advance, no hints, "I don't know" everywhere | Met | Browser test, `tests/unit/engine.test.ts` |
| 4 | "I don't know" writes nothing, and the papers stay a proof | Met | Browser test, and 200 of 200 in `docs/BENCHMARK.md` |
| 5 | Touching a mark opens its line | Met | Browser test at both sizes, `tests/api/jobs.test.ts` |
| 6 | A line can't be changed, and one changed in the database is named | Met | `tests/api/jobs.test.ts` |
| 7 | A form that differs by one byte is not written on | Met | Browser test, `tests/api/jobs.test.ts` |
| 8 | Every filled paper is opened again and compared before anyone gets it | Met | `src/product/pdf.ts`, `npm run bench` |
| 9 | Notes say what is so and never what to choose | Met | 5,845 of 5,845 planted faults named, 0 untrue notes on 200 good sets. The faults are ours |
| 10 | The customer's page and email say nothing until the code | Met | Browser test reads the page's whole source before the code and after the link is stopped, and the title after the code. `tests/api/jobs.test.ts` |
| 11 | The court's text about a private address comes before the address | Met | `tests/unit/engine.test.ts` |
| 12 | Every court line we quote is in the court's document | Met | 356 found by `npm run quotes:court`, and 2 on web pages read by eye |
| 13 | Isolation | Met | `tests/api/isolation.test.ts` calls every route as another office |
| 14 | axe WCAG 2.1 AA, 360 px, keyboard | Met | Browser tests visit every page and every tab at both sizes |

## Measured

On January 1, 2027, from a clean copy after `npm ci`:

- 142 unit and API tests pass, run again the same day after days and times were put on Arizona time. 20 browser runs pass (10 journeys, laptop and 360 px phone).
- Lighthouse on a phone profile: home page performance 96, 97 and 95; How it works 98; How we tested it 99. Accessibility, best practices and search 100 on all three.
- Home page: 246 KB before pictures.
- `docker compose up --build` starts, answers its health check, opens the sample and prints a set.
- `npm audit`: no known problems.
- The method: `docs/BENCHMARK.md`. Run on the court's own six PDFs on our computer, and on our practice forms.

## Not done, and limits

- **The faults and the customers are ours.** We have no papers that a court turned away, so we can't say how many mistakes the notes would miss.
- **One county, one kind of case.** The form versions are those the court had on December 31, 2026. When one changes, Selfile writes nothing on it until someone reads the new one.
- **The record shows what was on the screen and what was chosen.** It can't show what the customer understood, or what was said in the room.
- **Someone who can rewrite the whole database could rebuild the seals.** The printed and signed record is the stronger proof.
- **The customer's browser and inbox remember the website's address.** Choose a plain one.
- Our own Spanish sentences are marked with a star. Nobody has checked them. The filled papers are the English forms.
- Payment and email are tested with stand-ins, not with a real Stripe or mail account.
- The privacy and terms pages are drafts that need a lawyer.

What the owner must supply is at the end of `docs/MARKET.md`.
