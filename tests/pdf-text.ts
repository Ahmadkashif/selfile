import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
/** The words on every page, and what is written in its boxes, read by a different library from the one that wrote them. */
export async function pdfText(bytes: Uint8Array): Promise<string> {
  const task = getDocument({ data: new Uint8Array(bytes), verbosity: 0, useSystemFonts: true }), doc = await task.promise, out: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) { const p = await doc.getPage(n); for (const i of (await p.getTextContent()).items) if ("str" in i) out.push(i.str); for (const a of await p.getAnnotations()) if (typeof a.fieldValue === "string") out.push(a.fieldValue); }
  await task.destroy(); return out.join(" ").replace(/\s+/g, " ");
}
