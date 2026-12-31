"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Form } from "@/client/form";
import { send } from "@/client/send";

type Took = { name: string; form: string | null; says: string };
export function UploadForms() {
  const router = useRouter(), [took, setTook] = useState<Took[]>([]), [has, setHas] = useState(false);
  return <><Form button="Check and keep these forms" done={() => router.refresh()} action={async (_, form) => { if (!has) throw new Error("Choose at least one PDF."); const r = await send<{ took: Took[] }>("/api/court-forms", new FormData(form)); setTook(r.took); form.reset(); setHas(false); }}>
    <p className="field"><label htmlFor="blank-forms">The PDFs you saved from the court&apos;s site</label><input id="blank-forms" type="file" name="file" multiple accept="application/pdf" onChange={(e) => setHas(!!e.target.files?.length)} /></p></Form>
    {took.length > 0 && <div role="status"><ul className="took">{took.map((t, i) => <li key={i} className={t.form ? "" : "bad"}><b>{t.name}</b> {t.says}</li>)}</ul></div>}</>;
}
