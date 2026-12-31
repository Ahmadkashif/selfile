/** Puts the worker that draws a PDF on the screen into public/viewer, so it loads from our own address. */
import { cpSync, mkdirSync } from "node:fs";
const to = new URL("../public/viewer/", import.meta.url);
mkdirSync(to, { recursive: true });
cpSync(new URL("../node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url), new URL("pdf.worker.min.mjs", to));
