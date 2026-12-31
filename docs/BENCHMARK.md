# How well it does

Run `npm run bench`. The customers are made up and the faults are ours. None of this is about papers a real court turned away: we have no such papers.

## The papers say what the customer chose

200 customers were made by a program, each with about 50 answers that fit together. Selfile filled the six papers for each one. A second program, written apart and working backwards, read every box in the finished PDFs and worked out what the customer must have answered.

| Papers | Answers compared | Different | Boxes and lines read |
|---|---|---|---|
| Our practice forms | 9,685 | 0 | 64,600 |
| The court's own six PDFs, read on this computer on 01/01/2027 | 9,685 | 0 | 64,600 |

Two more customers were worked out on paper before the program was written, from the words printed on the court's forms. Every field on the court's six PDFs held what the paper said: 726 of 726. See [PAPER-CASES.md](PAPER-CASES.md).

When the customer said "I don't know", nothing was written for that question: 200 of 200.

## Faults, against typing in the same PDFs

The simple way is to open the court's own PDF in a viewer and type. None of the 363 fields in the six files is required, none checks another, and no two boxes shut each other off (`tools/court-files.ts`). So a viewer says nothing about any of these.

We spoiled good sets in 37 ways.

| | Faults planted | Selfile named | A plain viewer named |
|---|---|---|---|
| Something the court's form or instructions ask for | 3,981 | 3,981 | 0 |
| Two answers that don't fit together | 1,864 | 1,864 | 0 |
| All | 5,845 | 5,845 | 0 |

On the 200 good sets Selfile raised 0 notes that weren't true. It did raise true ones, such as the court's line about a lawyer when there is a retirement plan.

These are faults we thought of, and the notes were written with the same list in mind. So this shows that the notes work. It doesn't show how many kinds of mistake exist.

| Fault | Named | Planted |
|---|---|---|
| Section 3 box left empty: covenant | 200 | 200 |
| Section 3 box left empty: broken | 200 | 200 |
| Section 3 box left empty: conciliation | 200 | 200 |
| Section 4, venue, left empty | 200 | 200 |
| Section 5, neither has 90 days | 200 | 200 |
| Section 5 ticked for me, section 1 says 2 months | 134 | 134 |
| Section 6.a, no box ticked | 200 | 200 |
| Section 7.a, no box ticked | 200 | 200 |
| 6.a, seven pieces of furniture on six lines | 151 | 151 |
| 7.a, six debts on five lines | 115 | 115 |
| 6.b, no party ticked for an item | 116 | 116 |
| 6.b, an item with no value | 116 | 116 |
| 6.b, "as described below" with nothing below | 116 | 116 |
| 6.b left empty | 200 | 200 |
| 7.b left empty | 200 | 200 |
| A retirement plan, with no word about a lawyer | 101 | 101 |
| Section 9 left empty | 200 | 200 |
| Section 9, support with no reason | 66 | 66 |
| Section 9, support for neither party | 66 | 66 |
| Pregnant, and nothing about the parents | 200 | 200 |
| Wrong type of case on the cover sheet | 200 | 200 |
| Interpreter not marked | 200 | 200 |
| Other party not described on the injunction | 200 | 200 |
| Representing box left empty | 200 | 200 |
| Section 9 says nobody gets support, request C asks for it | 134 | 134 |
| Section 9 gives support, request C is empty | 66 | 66 |
| The same party gets support and pays it | 66 | 66 |
| Property listed, request D empty | 151 | 151 |
| Debts listed, request E empty | 115 | 115 |
| 6.a says there is property, none is listed | 151 | 151 |
| 7.a says there are debts, none is listed | 115 | 115 |
| 6.b says both some and none | 200 | 200 |
| 7.b says both some and none | 200 | 200 |
| Pregnant and not pregnant | 200 | 200 |
| Separated before they married | 115 | 115 |
| Married in the future | 200 | 200 |
| Both parties ticked for one item | 151 | 151 |

## What a person still has to catch

- A wrong fact. If the customer gives the wrong date of marriage, the papers will hold the wrong date.
- A choice the customer didn't understand. The record shows what was on the screen. It can't show what they understood.
- Anything about the law. No lawyer and no working preparer has checked Selfile.
