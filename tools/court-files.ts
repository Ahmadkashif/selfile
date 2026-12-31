/** What the court's PDFs check by themselves when a person types in them: COURT_FORMS=/folder node tools/court-files.ts */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PDFCheckBox, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRadioGroup, PDFTextField } from "pdf-lib";
import { courtMap } from "./court-map.ts";
const from = process.env.COURT_FORMS; if (!from) throw new Error("Set COURT_FORMS to the folder with the court's PDFs.");
const total = { fields: 0, required: 0, scripts: 0, limits: 0, shared: 0 };
for (const [form, { file }] of Object.entries(courtMap)) {
  const pdf = await PDFDocument.load(readFileSync(join(from, file)), { ignoreEncryption: true }), fields = pdf.getForm().getFields(), n = { fields: fields.length, required: 0, scripts: 0, limits: 0, shared: 0 };
  for (const f of fields) {
    const d = f.acroField.dict, flags = d.lookupMaybe(PDFName.of("Ff"), PDFNumber)?.asNumber() ?? 0; if (flags & 2) n.required++;
    if (f instanceof PDFTextField && f.getMaxLength()) n.limits++;
    if (f instanceof PDFRadioGroup || (f instanceof PDFCheckBox && f.acroField.getWidgets().length > 1)) n.shared++;
    for (const x of [d, ...f.acroField.getWidgets().map((w) => w.dict)]) if (x.lookupMaybe(PDFName.of("AA"), PDFDict)) { n.scripts++; break; }
  }
  for (const k of Object.keys(n) as (keyof typeof n)[]) total[k] += n[k];
  const open = pdf.catalog.lookup(PDFName.of("OpenAction")), names = pdf.catalog.lookupMaybe(PDFName.of("Names"), PDFDict);
  console.log(form, JSON.stringify(n), "when opened:", open instanceof PDFDict ? String(open.get(PDFName.of("S"))) : open ? "goes to a page" : "nothing", "| scripts in the file:", !!names?.has(PDFName.of("JavaScript")) || pdf.catalog.has(PDFName.of("AA")));
}
console.log("all", JSON.stringify(total));
