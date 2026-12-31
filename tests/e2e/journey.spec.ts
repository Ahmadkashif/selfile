import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { type Answer, type Answers, asked, optionsOf, type Question, questionById } from "../../src/engine";
import { marisolAnswers } from "../../src/product/made-up";
import { pdfText } from "../pdf-text";
import { checkPage, lastMail, linkIn, newEmail, openMenu, password, signIn, signUp } from "./helpers";

// Each run has its own address, so the sign-up limit does not stop the tests.
test.beforeEach(async ({ context }, info) => {
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.1.${info.workerIndex}.${info.parallelIndex + info.testId.charCodeAt(0) + info.testId.charCodeAt(5)}` });
});

/** What the customer's answers look like on the screen, one question at a time. */
async function answer(page: Page, q: Question, a: Answer) {
  const ask = page.locator("form.ask"), choose = async (words: string) => { const i = ask.locator("label").filter({ has: page.locator(".say > span:first-child").getByText(words, { exact: true }) }).locator("input").first(); await i.check(); };
  await expect(ask.locator("legend .say > span").first()).toHaveText(q.ask.en);
  if ("picks" in a) for (const id of a.picks) await choose(optionsOf(q).find((o) => o.id === id)!.words.en);
  else if ("fields" in a && q.kind === "fields") for (const f of q.fields) { const v = a.fields[f.id]; if (v) await ask.getByLabel(f.words.en, { exact: true }).fill(v); }
  else if ("rows" in a) {
    if (!a.rows.length) await choose("Nothing to list");
    for (const [i, r] of a.rows.entries()) {
      if (i) await ask.getByRole("button", { name: "Add a line" }).click();
      const line = ask.locator(".rows li").nth(i), inputs = line.locator(".cells input"), car = "vin" in r, order = car ? [r.year, r.what, r.model, r.vin, r.lien, r.value] : [r.what, r.value];
      for (const [n, v] of order.entries()) await inputs.nth(n).fill(v ?? "");
      if (r.who === "a" || r.who === "both") await line.getByRole("checkbox").first().check(); if (r.who === "b" || r.who === "both") await line.getByRole("checkbox").nth(1).check();
    }
  }
  await ask.getByRole("button", { name: "Save and go on" }).click();
}
const tab = async (page: Page, name: string) => { const t = page.getByRole("tab", { name }); await t.click(); await expect(t).toHaveAttribute("aria-selected", "true"); };
const sample = async (page: Page) => { await page.goto("/"); await page.getByRole("button", { name: "Open the sample jobs" }).first().click(); await page.waitForURL("**/app"); };
const newJob = async (page: Page, name: string) => { await page.goto("/app"); await page.getByLabel("A name for the job").fill(name); await page.getByRole("button", { name: "Start the questions" }).click(); await expect(page.getByRole("heading", { level: 1, name })).toBeVisible(); };
const print = async (page: Page, name: string) => { const got = page.waitForEvent("download"); await page.getByRole("link", { name, exact: true }).click(); return pdfText(new Uint8Array(readFileSync(await (await got).path()))); };

test("a preparer signs up, asks every question, reads the notes, has it read back and prints three sets", async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await signUp(page, "June", "Larkfield Documents");
  await expect(page.getByText("your office adds them once")).toBeVisible(); await checkPage(page);
  await page.goto("/app/forms"); await page.getByLabel("The PDFs you saved from the court's site").setInputFiles({ name: "changed.pdf", mimeType: "application/pdf", buffer: Buffer.concat([readFileSync("assets/practice/petition.pdf"), Buffer.from("\n")]) });
  await page.getByRole("button", { name: "Check and keep these forms" }).click(); await expect(page.locator(".took .bad")).toContainText("changed.pdf"); await checkPage(page);
  await page.getByRole("button", { name: "Use practice forms" }).click(); await expect(page.getByText("Practice form, not a court form").first()).toBeVisible();

  await newJob(page, "File 27-014");
  for (const box of await page.locator("form.ask input").all()) await expect(box).not.toBeChecked();
  await page.locator("form.ask label").first().click(); await page.getByRole("button", { name: "Save and go on" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Say who is at the keyboard first" })).toBeVisible();
  await page.getByLabel("The customer", { exact: true }).check();
  let had: Answers = {}, n = 0; const wants: Answers = { ...marisolAnswers, support: { unknown: true } as Answer };
  for (;;) { // The list of questions grows and shrinks with the answers, as it does for a real customer.
    const q = asked(had).find((x) => !had[x.id]); if (!q) break; if (++n > 80) throw new Error("The questions don't end.");
    const a = wants[q.id]; if (!a) throw new Error(`No answer for ${q.id}`);
    if ("unknown" in a) { await page.locator("form.ask").getByLabel("I don't know").check(); await page.getByRole("button", { name: "Save and go on" }).click(); await expect(page.getByText("\"I don't know\" is on the record.")).toBeVisible(); await checkPage(page); await page.getByRole("button", { name: "Go to the next question" }).click(); }
    else await answer(page, q, a);
    had = { ...had, [q.id]: a };
  }
  await expect(page.getByText("That was the last question.")).toBeVisible();

  await tab(page, "Notes"); await expect(page.getByText("Section 9: the customer said \"I don't know\"")).toBeVisible();
  await page.locator(".notes li", { hasText: "the customer said" }).getByRole("button", { name: "Section 9" }).click();
  await page.getByText("The customer asked which one to choose").click(); await page.getByLabel("What they asked").fill("Should I say nobody gets support?"); await page.getByLabel("Told them to ask a lawyer").check(); await page.getByRole("button", { name: "Write it on the record" }).click(); await expect(page.locator(".advice li")).toContainText("Should I say nobody gets support?");
  await answer(page, questionById.get("support")!, marisolAnswers.support!); await expect(page.locator("form.ask legend")).not.toContainText("9. SPOUSAL");
  await tab(page, "Notes"); await expect(page.getByText("Still open")).toHaveCount(0); await checkPage(page);
  for (;;) { const b = page.getByRole("button", { name: /^I have read this/ }), left = await b.count(); if (!left) break; await b.first().click(); await expect(b).toHaveCount(left - 1); }

  await tab(page, "Read back"); expect(await print(page, "Set 1, for the Clerk")).toContain("Not ready to file"); await checkPage(page);
  await page.getByLabel("Customer's name").fill("Marisol J. Tavener"); await page.locator(".sign").getByLabel("The customer", { exact: true }).check(); await page.getByRole("button", { name: "These are my answers" }).click();
  await expect(page.getByText("Ready, on practice forms")).toBeVisible();
  const set = await print(page, "Set 1, for the Clerk"); expect(set).not.toContain("Not ready to file"); expect(set).toContain("Practice form, not a court form");
  const record = await print(page, "Record of answers"); for (const s of ["Should I say nobody gets support?", "I don't know", "Neither party is entitled", "Marisol J. Tavener"]) expect(record).toContain(s);
  expect(await print(page, "Filing sheet")).toContain("Social Security");

  // Touch a box on the paper and the line behind it opens.
  await tab(page, "Papers"); const box = page.getByRole("button", { name: "Section 9: show the record" }).first(); await expect(box).toBeAttached({ timeout: 20_000 }); await box.click();
  const line = page.locator(".lines li.on"); await expect(line).toContainText("Neither party is entitled"); await expect(line.locator(".chosen")).toContainText("Neither party is entitled"); await expect(line).toContainText("At the keyboard: Customer"); await expect(line).toBeInViewport(); await checkPage(page);
  const back = line.getByRole("button", { name: "See it on the paper" }); if (page.viewportSize()!.width < 900) { await back.click(); await expect(box).toBeInViewport(); await box.click(); await expect(line).toBeInViewport(); } else await expect(back).toBeHidden();
  await page.locator(".lines li", { hasText: "Injunction, Party B" }).getByRole("button").first().click(); await line.getByRole("button", { name: "See it on the paper" }).click(); await expect(page.getByRole("button", { name: "Injunction, Party B: show the record" }).first()).toBeInViewport({ timeout: 20_000 });
  await page.getByRole("button", { name: "Petition", exact: true }).click(); await box.click();
  // A change later adds a line, and the papers are a proof again.
  await line.getByRole("button", { name: "Go to the question" }).click(); await page.getByLabel("The customer", { exact: true }).check(); await answer(page, questionById.get("support")!, { picks: ["entitled"] });
  await expect(page.getByText("Proof only")).toBeVisible(); await tab(page, "Papers"); await expect(page.locator(".lines li.old", { hasText: "Neither party" })).toContainText("Changed later. This line stays.");
  await tab(page, "Read back"); await page.getByText("Close or delete this job").click(); await page.getByRole("button", { name: "Close this job" }).click(); await expect(page.getByText("This job is closed. You can read and print it.")).toBeVisible();
  expect(errors).toEqual([]);
});

test("a customer answers alone from a link that says nothing until the code is typed, and the office can stop it", async ({ page, browser }, info) => {
  await sample(page); await page.getByRole("link", { name: "Sample: Lindqvist" }).click(); await tab(page, "Customer's own link");
  await page.getByRole("button", { name: /Make a link|New code/ }).first().click(); await expect(page.locator(".code b")).toBeVisible(); await checkPage(page);
  const code = (await page.locator(".code b").innerText()).replace(" ", ""), url = await page.locator("#the-link").inputValue(); expect(url).toMatch(/\/s\/[\w-]+$/);
  const other = await browser.newContext({ viewport: info.project.use.viewport }), theirs = await other.newPage(), res = await theirs.goto(url);
  const plain = (text: string, which: string) => { for (const w of ["divorce", "lindqvist", "court", "petition", "spouse", "selfile", "law firm", "document preparer"]) expect(text.toLowerCase(), `The ${which} page says "${w}"`).not.toContain(w); };
  plain(`${await res!.text()} ${await theirs.title()}`, "closed");
  expect(res!.headers()["x-robots-tag"]).toContain("noindex"); expect(res!.headers()["referrer-policy"]).toBe("same-origin"); await expect(theirs.locator("meta[name=referrer]")).toHaveAttribute("content", "no-referrer"); await checkPage(theirs);
  await theirs.getByLabel("Code").fill(code === "111111" ? "222222" : "111111"); await theirs.getByRole("button", { name: "Open", exact: true }).click(); await expect(theirs.getByRole("alert").filter({ hasText: /\S/ })).toBeVisible();
  await theirs.getByLabel("Code").fill(code); await theirs.getByRole("button", { name: "Open", exact: true }).click(); await expect(theirs.locator("form.ask")).toBeVisible(); expect(await theirs.title()).toBe("A page to fill in"); await checkPage(theirs);
  await theirs.locator("form.ask").getByLabel("I don't know").check(); await theirs.getByRole("button", { name: /Save and go on/ }).click(); await expect(theirs.locator(".stop")).toBeVisible(); await checkPage(theirs);
  await page.reload(); await tab(page, "Papers"); await expect(page.locator(".lines li").last()).toContainText("I don't know");
  await tab(page, "Customer's own link"); await page.getByRole("button", { name: "Stop the link now" }).click(); await expect(page.getByText("The link has stopped.")).toBeVisible();
  await theirs.locator("form.ask").getByRole("button", { name: /Save and go on/ }).click(); await expect(theirs.locator("form.ask [role=alert]")).not.toBeEmpty(); const gone = (await theirs.goto(url))!; expect(gone.status()).toBe(404); plain(`${await gone.text()} ${await theirs.title()}`, "stopped"); await checkPage(theirs);
  await other.close();
});

test("leaving takes the customer's page away and locks it", async ({ page, browser }) => {
  await sample(page); await page.getByRole("link", { name: "Sample: Brandvold" }).click(); await tab(page, "Customer's own link"); await page.getByRole("button", { name: /Make a link/ }).click();
  const code = (await page.locator(".code b").innerText()).replace(" ", ""), url = await page.locator("#the-link").inputValue(), other = await browser.newContext(), theirs = await other.newPage(); await theirs.goto(url); await theirs.getByLabel("Code").fill(code); await theirs.getByRole("button", { name: "Open", exact: true }).click();
  await expect(theirs.getByRole("heading", { name: /Read your answers/ })).toBeVisible(); await expect(theirs.getByText("9 Placeholder Court")).toHaveCount(0);
  await theirs.getByRole("button", { name: /Leave this page/ }).click(); await theirs.waitForURL("about:blank"); await theirs.goto(url); await expect(theirs.getByLabel("Code")).toBeVisible(); await other.close();
});

test("invite a colleague, reset a password, export and delete", async ({ page, browser }) => {
  const email = await signUp(page, "Owner", "Corner Papers"); await newJob(page, "File 9");
  const guest = newEmail("guest"); await page.goto("/app/settings"); await page.getByLabel("Email of the person to invite").fill(guest); await page.getByRole("button", { name: "Invite", exact: true }).click(); await expect(page.getByText(guest)).toBeVisible();
  const other = await browser.newContext(), theirs = await other.newPage(); await theirs.goto(linkIn(lastMail(guest))); await expect(theirs.getByRole("heading", { name: "Join Corner Papers" })).toBeVisible(); await checkPage(theirs);
  await theirs.getByLabel("Your name").fill("Guest"); await theirs.getByLabel("Password").fill(password); await theirs.getByRole("button", { name: "Create account and join" }).click(); await expect(theirs.getByRole("link", { name: "File 9" })).toBeVisible();
  await theirs.goto("/app/settings"); await expect(theirs.getByRole("button", { name: "Delete workspace" })).toHaveCount(0); await other.close();
  await openMenu(page); await page.getByRole("button", { name: "Sign out" }).click(); await page.waitForURL("**/");
  await page.goto("/forgot"); await page.getByLabel("Email").fill(email); await page.getByRole("button", { name: "Send me a link" }).click(); await expect(page.getByText("a link is on its way")).toBeVisible();
  await page.goto(linkIn(lastMail(email))); await page.getByLabel("New password").fill("a brand new password"); await page.getByRole("button", { name: "Save new password" }).click(); await page.waitForURL("**/sign-in?reset=1");
  await signIn(page, email, "a brand new password"); await expect(page.getByRole("link", { name: "File 9" })).toBeVisible();
  await page.goto("/app/history"); await expect(page.getByText("Owner opened File 9")).toBeVisible();
  await page.goto("/app/settings"); const zip = page.waitForEvent("download"); await page.getByRole("link", { name: "Download everything" }).click(); expect((await zip).suggestedFilename()).toMatch(/\.zip$/);
  await page.getByRole("button", { name: "Delete workspace" }).click(); await page.getByRole("button", { name: "Yes, delete workspace" }).click(); await page.waitForURL("**/welcome");
});

test("the sample needs no account, and every screen of it is accessible", async ({ page }) => {
  test.setTimeout(150_000); await sample(page); await expect(page.getByText("These customers are made up")).toBeVisible(); await checkPage(page);
  for (const name of ["Sample: Brandvold", "Sample: Lindqvist", "Sample: Tavener"]) { await page.goto("/app"); await page.getByRole("link", { name }).click(); for (const t of ["Questions", "Papers", "Notes", "Customer's own link", "Read back"]) { await tab(page, t); await checkPage(page); } }
});

test("the tabs work by keyboard", async ({ page }) => {
  await sample(page); await page.getByRole("link", { name: "Sample: Tavener" }).click(); await page.getByRole("tab", { name: "Questions" }).focus();
  await page.keyboard.press("ArrowRight"); await expect(page.getByRole("tab", { name: "Papers" })).toBeFocused(); await page.keyboard.press("ArrowLeft"); await page.keyboard.press("ArrowLeft"); await expect(page.getByRole("tab", { name: "Read back" })).toBeFocused();
});

test("the home page writes a line for every tick and never takes one out", async ({ page }) => {
  await page.goto("/"); const lines = page.locator(".pink-copy li"), sheet = page.locator(".top-copy"); await expect(lines).toHaveCount(2); for (const b of await sheet.locator("input").all()) await expect(b).not.toBeChecked();
  await sheet.getByLabel("Neither party is entitled to spousal maintenance/support (alimony)").check(); await expect(lines).toHaveCount(3);
  await sheet.getByLabel("Tick this box").check(); await expect(page.locator(".noticed")).toContainText("Section 9");
  await sheet.getByRole("group", { name: "Section 9", exact: true }).getByLabel("I don't know").check(); await expect(lines).toHaveCount(5); await expect(page.locator(".pink-copy li.old")).toContainText("Changed later. This line stays."); await checkPage(page);
});

test("on a phone the links are behind one Menu button", async ({ page }, info) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Menu", exact: true }), link = page.locator("header").getByRole("link", { name: "Pricing" });
  if (info.project.name !== "phone") { await expect(button).toBeHidden(); await expect(link).toBeVisible(); return; }
  await expect(link).toBeHidden();
  expect((await page.locator("header").boundingBox())!.height).toBeLessThan(80);
  await button.click(); await checkPage(page);
  await page.keyboard.press("Escape"); await expect(link).toBeHidden(); await expect(button).toBeFocused();
  await button.click(); await link.click();
  await page.waitForURL("**/pricing"); await page.getByRole("contentinfo").getByRole("link", { name: "Contact" }).click(); await page.waitForURL("**/contact");
  await page.getByLabel("Your name").fill("Sam");
  await page.getByLabel("Email").fill("sam@example.com");
  await page.getByLabel("Message").fill("Hello there");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Your message is saved")).toBeVisible();
});

test("wrong password says so", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("every page is accessible and fits the screen", async ({ page }) => {
  test.setTimeout(120_000);
  for (const path of ["/", "/how-it-works", "/method", "/pricing", "/help", "/contact", "/privacy", "/terms", "/sign-up", "/sign-in", "/forgot", "/reset", "/no-such-page"]) { await page.goto(path); await checkPage(page); }
  await signUp(page);
  for (const path of ["/app", "/app/forms", "/app/files", "/app/history", "/app/settings", "/app/account"]) { await page.goto(path); await checkPage(page); }
});
