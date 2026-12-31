// Takes the website's pictures from the sample jobs, with the server running: node tests/shots.mjs [folder]
import { mkdirSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { chromium } from "@playwright/test";
const base = process.env.APP_URL ?? "http://127.0.0.1:5219", out = process.argv[2] ?? "public/shots"; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined }), c = await b.newContext({ viewport: { width: 1360, height: 1000 }, deviceScaleFactor: 2 }), p = await c.newPage();
const hide = (x) => x.addStyleTag({ content: "nextjs-portal{display:none!important}" });
/** Part of the screen, from the top left of the thing named, at the size the pages expect. */
const shot = async (name, at, width, height) => { await p.locator(at).first().evaluate((el) => scrollTo({ top: el.getBoundingClientRect().top + scrollY - 12, behavior: "instant" })); await wait(500); const box = await p.locator(at).first().boundingBox(); await p.screenshot({ path: `${out}/${name}.png`, clip: { x: Math.max(0, Math.floor(box.x) - 10), y: Math.max(0, Math.floor(box.y) - 10), width, height } }); };
await p.goto(base); await p.getByRole("button", { name: "Open the sample jobs" }).first().click(); await p.waitForURL("**/app");
const open = async (name) => { await p.goto(`${base}/app`); await p.getByRole("link", { name }).click(); await p.getByRole("tab", { name: "Questions" }).waitFor(); await hide(p); }, tab = (name) => p.getByRole("tab", { name }).click();
await p.goto(`${base}/app/forms`); await hide(p); await shot("forms", ".form-list", 980, 480);
await open("Sample: Lindqvist"); await p.locator(".index button", { hasText: "Section 9" }).first().click(); await shot("question", ".ask", 1240, 530);
await open("Sample: Brandvold"); await tab("Notes"); await shot("notes", ".notes section:nth-of-type(2)", 960, 620); await tab("Customer's own link"); await p.getByRole("button", { name: "Make a link" }).click(); await p.locator(".code b").waitFor(); const url = await p.locator("#the-link").inputValue();
await open("Sample: Tavener"); await tab("Read back"); await shot("readback", ".readback", 780, 620); await shot("print", ".finish", 600, 620);
await tab("Papers and record"); await wait(3500); await p.getByRole("button", { name: "Section 9: show the record" }).first().click(); await wait(1200); await p.getByRole("button", { name: "Section 9: show the record" }).first().evaluate((el) => scrollTo({ top: el.getBoundingClientRect().top + scrollY - 330, behavior: "instant" })); await wait(500); await p.screenshot({ path: `${out}/record.png`, clip: { x: 15, y: 0, width: 1330, height: 720 } });
const g = await (await b.newContext({ viewport: { width: 360, height: 560 }, deviceScaleFactor: 2 })).newPage(); await g.goto(url); await hide(g); await wait(500); await g.screenshot({ path: `${out}/door.png` });
// The picture people see when they share a link to the site.
const q = await (await b.newContext({ viewport: { width: 1200, height: 630 } })).newPage(); await q.goto(base); await hide(q); await wait(500); await q.screenshot({ path: `${out}/share.png` });
await b.close();
