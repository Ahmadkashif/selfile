"use client";
import { useEffect, useRef, useState } from "react";
import { Ask, Beside, Say, Unchecked } from "@/client/ask";
import { Field, Form } from "@/client/form";
import { send } from "@/client/send";
import { asked, infoPhone, isUnknown, noAdvice, parts, quotes, said, short, type Words } from "@/engine";
import type { GuestView } from "@/product/jobs";

export function CodeForm({ token }: { token: string }) {
  return <><p>Type the six-number code you were given by phone or in person.</p><p lang="es">Escriba el código de seis números que le dieron por teléfono o en persona.</p>
    <Form button="Open" action={async (v) => { await send(`/api/shared/${token}`, { do: "code", code: v.code.replace(/\s/g, "") }); location.reload(); }}><Field label="Code" name="code" inputMode="numeric" autoComplete="off" maxLength={7} /></Form></>;
}
const own = (en: string, es: string): Words => ({ en, es, own: true });
const t = {
  leave: own("Leave this page", "Salir de esta página"), start: own("Start", "Empezar"), back: own("Back", "Atrás"), next: own("Go to the next question", "Ir a la siguiente pregunta"),
  a: own("These are the questions on the court's papers for a divorce without children under 18. You answer them. Nobody chooses for you, and nothing is chosen until you choose it.", "Estas son las preguntas de los documentos del tribunal para un divorcio sin hijos menores de 18 años. Usted las contesta. Nadie elige por usted y nada está elegido hasta que usted lo elija."),
  b: own("The court's own words are beside each question. This page can't tell you what to answer. \"I don't know\" is always an answer.", "Las palabras del tribunal están junto a cada pregunta. Esta página no puede decirle qué contestar. \"No sé\" siempre es una respuesta."),
  c: own("Every answer is kept with the time, even if you change it later. The office that sent you this page reads your answers.", "Cada respuesta se guarda con la hora, aunque la cambie después. La oficina que le envió esta página lee sus respuestas."),
  d: own("\"Leave this page\" closes it at once. Nobody can open it again without the code. The address stays in this browser's history until someone clears it.", "\"Salir de esta página\" la cierra de inmediato. Nadie puede abrirla otra vez sin el código. La dirección queda en el historial de este navegador hasta que alguien lo borre."),
  stop: own("\"I don't know\" is written down. This question stops here. The office will talk with you about it.", "\"No sé\" queda anotado. Esta pregunta termina aquí. La oficina hablará con usted."),
  askIt: own("I want to ask which one to choose", "Quiero preguntar cuál elegir"), yours: own("Your question", "Su pregunta"), write: own("Write it down for the office", "Anotarlo para la oficina"),
  check: own("Read your answers", "Lea sus respuestas"), change: own("Change", "Cambiar"), name: own("Type your name", "Escriba su nombre"), mine: own("I read these answers. I chose each one myself.", "Leí estas respuestas. Yo elegí cada una."), sign: own("These are my answers", "Estas son mis respuestas"),
  open: own("Some answers are \"I don't know\" or are missing. The office will call you about them. You can leave now. Everything is saved.", "Algunas respuestas son \"No sé\" o faltan. La oficina le llamará. Ya puede salir. Todo está guardado."), done: own("Done. The office has your answers. You can leave this page now.", "Listo. La oficina tiene sus respuestas. Ya puede salir de esta página."), hid: own("Saved. Not shown here.", "Guardado. No se muestra aquí."),
} satisfies Record<string, Words>;

/** The customer's own page. It fits a phone, and one touch takes it away. */
export function Guest({ token, first }: { token: string; first: GuestView }) {
  const [v, setV] = useState(first), { lang } = v, list = asked(v.answers), [at, setAt] = useState<string>(Object.keys(first.answers).length ? (list.find((q) => !v.answers[q.id])?.id ?? "read") : "start"), [stopped, setStopped] = useState(false), [note, setNote] = useState(""), top = useRef<HTMLDivElement>(null), moved = useRef(false);
  const q = list.find((x) => x.id === at), here = q ? list.indexOf(q) : list.length;
  useEffect(() => { if (!moved.current) return; top.current?.focus({ preventScroll: true }); scrollTo(0, 0); }, [at]);
  const move = (id: string) => { moved.current = true; setStopped(false); setNote(""); setAt(id); }, act = async (body: object) => { const { page } = await send<{ page: GuestView }>(`/api/shared/${token}`, body); setV(page); return page; };
  const leave = () => { document.body.hidden = true; void fetch(`/api/shared/${token}`, { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: "{\"do\":\"leave\"}" }).finally(() => location.replace("about:blank")); };
  const say = (w: Words) => <Say w={w} lang={lang} />, open = list.filter((x) => !v.answers[x.id] || isUnknown(v.answers[x.id]));
  return <main className="guest"><header><p>{q ? `${here + 1} / ${list.length}` : ""}</p><button type="button" className="button" onClick={leave}>{say(t.leave)}</button></header>
    <div ref={top} tabIndex={-1} className="guest-body">
      {at === "start" && <><h1>A page to fill in</h1>{[t.a, t.b, t.c, t.d].map((w) => <p key={w.en}>{say(w)}</p>)}<button type="button" className="button" onClick={() => move(list[0].id)}>{say(t.start)}</button></>}
      {q && <><h1 className="part">{say(parts.find((p) => p.id === q.part)!.name)}</h1><Ask key={q.id} q={q} lang={lang} answer={v.hidden.includes(q.id) ? undefined : v.answers[q.id]} hidden={v.hidden.includes(q.id)} onSave={async (a) => { const p = await act({ do: "answer", question: q.id, answer: a }); if ("unknown" in a) return setStopped(true); const l = asked(p.answers); move(l[l.findIndex((x) => x.id === q.id) + 1]?.id ?? "read"); }}>
          <button type="button" className="quiet" onClick={() => move(list[here - 1]?.id ?? "start")}>{say(t.back)}</button>{v.answers[q.id] && !stopped && <button type="button" className="quiet" onClick={() => move(list[here + 1]?.id ?? "read")}>{say(t.next)}</button>}</Ask>
        {stopped && <div role="status" className="stop"><p>{say(t.stop)}</p><p>{say(quotes.attorney.words)}</p><button type="button" className="quiet" onClick={() => move(list[here + 1]?.id ?? "read")}>{say(t.next)}</button></div>}
        <Beside q={q} lang={lang} />
        <details className="advice" key={`a${q.id}`}><summary>{say(t.askIt)}</summary><p>{noAdvice} The court&apos;s Information Center: {infoPhone}.</p><Form button={t.write.en} action={async (x) => { if (!x.words?.trim()) throw new Error("Write your question first."); await act({ do: "asked", question: q.id, words: x.words }); setNote("Written down. The office will see it."); }}><p className="field"><label htmlFor="mine">{say(t.yours)}</label><textarea id="mine" name="words" maxLength={1000} rows={3} /></p></Form><p role="status">{note}</p></details></>}
      {at === "read" && <><h1>{say(t.check)}</h1><dl className="mine">{list.map((x) => <div key={x.id}><dt>{say(x.ask)}</dt><dd>{v.hidden.includes(x.id) && !isUnknown(v.answers[x.id]) ? say(t.hid) : said(x, v.answers[x.id])} <button type="button" className="linklike" onClick={() => move(x.id)}>{say(t.change)}<span className="hidden"> {short[x.id]}</span></button></dd></div>)}</dl>
        {v.readback ? <p className="notice" role="status">{say(t.done)}</p> : open.length ? <p className="notice">{say(t.open)}</p> : <Form button={t.sign.en} action={async (x) => { await act({ do: "readback", name: x.name }); }}><p>{say(t.mine)}</p><Field label={lang === "es" ? "Type your name / Escriba su nombre*" : t.name.en} name="name" maxLength={80} autoComplete="off" /></Form>}</>}
      <Unchecked lang={lang} />
    </div></main>;
}
