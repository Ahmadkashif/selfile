/** Writes answers into the court's own PDF, then opens the result again and compares every box. */
import { createHash } from "node:crypto";
import { degrees, PDFCheckBox, PDFDocument, PDFTextField, rgb, StandardFonts } from "pdf-lib";
import { lay } from "../engine/lay.ts";
import type { Edition, Mark } from "../engine/types.ts";

export const sha256 = (b: Uint8Array | string) => createHash("sha256").update(b).digest("hex");
/** Every field and what it holds. A tick is true, an empty box or line is "". */
export async function readFields(bytes: Uint8Array): Promise<Record<string, string | true>> {
  const pdf = await PDFDocument.load(bytes);
  return Object.fromEntries(pdf.getForm().getFields().map((f) => [f.getName(), f instanceof PDFCheckBox ? f.isChecked() || "" : f instanceof PDFTextField ? f.getText() ?? "" : ""]));
}
export async function fillPdf(blank: Uint8Array, edition: Edition, marks: Mark[], proof: boolean): Promise<Uint8Array> {
  if (sha256(blank) !== edition.sha256) throw new Error("This file is not the version of the form that we know.");
  const pdf = await PDFDocument.load(blank), form = pdf.getForm(), font = await pdf.embedFont(StandardFonts.Helvetica), { ticks, lines } = lay(marks, edition);
  const want = new Map<string, string | true>();
  for (const s of ticks) { const [name] = edition.slots[s] ?? []; if (!name) throw new Error(`${edition.form} has no box for ${s}`); form.getCheckBox(name).check(); want.set(name, true); }
  for (const { slot, text, size } of lines) { const [name] = edition.slots[slot], f = form.getTextField(name); f.setText(text); f.setFontSize(size); want.set(name, text); }
  form.updateFieldAppearances(font);
  for (const f of form.getFields()) f.enableReadOnly();
  if (proof) for (const p of pdf.getPages()) {
    const { width, height } = p.getSize(), red = rgb(0.72, 0.1, 0.14);
    p.drawText("PROOF", { x: width / 2 - 150, y: height / 2 - 130, size: 130, font, color: red, opacity: 0.1, rotate: degrees(40) });
    p.drawText("Proof to read with the customer. Not ready to file.", { x: width / 2 - 105, y: 12, size: 9, font, color: red });
  }
  const out = await pdf.save(), got = await readFields(out);
  for (const [name, value] of Object.entries(got)) if (value !== (want.get(name) ?? "")) throw new Error(`"${name}" does not hold what was written. The paper was not made.`);
  return out;
}
