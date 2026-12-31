"use client";
import { useRouter } from "next/navigation";
import { Field, Form } from "@/client/form";
import { send } from "@/client/send";
export function NewJob() {
  const router = useRouter();
  return <Form button="Start the questions" action={async (v) => { const { job } = await send<{ job: { id: string } }>("/api/jobs", { name: v.name, lang: v.lang }); router.push(`/app/jobs/${job.id}`); }}>
    <Field label="A name for the job" name="name" maxLength={80} autoComplete="off" hint="A file number will do. The customer never sees it." />
    <fieldset className="field"><legend>Show the questions in</legend><label className="tickline"><input type="radio" name="lang" value="en" defaultChecked />English</label><label className="tickline"><input type="radio" name="lang" value="es" />English, with Spanish under it</label></fieldset></Form>;
}
