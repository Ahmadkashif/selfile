"use client";
import { useEffect, useRef, useState } from "react";
import { type FormId, short } from "@/engine";
import type { Place } from "@/product/jobs";

type Pdf = typeof import("pdfjs-dist");
type Got = { pages: [number, number][]; places: Place[] };
/** The filled paper itself, drawn from the same file that prints, with a button over every mark on it. */
export function Paper({ job, form, stamp, spot, name, choose }: { job: string; form: FormId; stamp: string; spot: string | null; name: string; choose: (q: string) => void }) {
  const [got, setGot] = useState<Got | null>(null), [error, setError] = useState(""), box = useRef<HTMLDivElement>(null), came = useRef(false);
  useEffect(() => {
    let live = true, stop = () => {};
    (async () => {
      const url = `/api/jobs/${job}/paper/${form}`, [a, b] = await Promise.all([fetch(`${url}?places`), fetch(url)]); if (!a.ok || !b.ok) throw new Error((await (a.ok ? b : a).json()).error);
      const places = (await a.json()) as Got, data = new Uint8Array(await b.arrayBuffer()); if (!live) return; setGot(places);
      const pdf = (await import("pdfjs-dist/legacy/build/pdf.mjs")) as unknown as Pdf; pdf.GlobalWorkerOptions.workerSrc = "/viewer/pdf.worker.min.mjs";
      const task = pdf.getDocument({ data, verbosity: 0 }); stop = () => void task.destroy(); const doc = await task.promise;
      for (let n = 1; n <= doc.numPages && live; n++) {
        const page = await doc.getPage(n), canvas = box.current?.querySelector<HTMLCanvasElement>(`[data-page="${n}"]`); if (!canvas || !live) return;
        const view = page.getViewport({ scale: 2 }); canvas.width = view.width; canvas.height = view.height; await page.render({ canvas, canvasContext: canvas.getContext("2d")!, viewport: view }).promise;
      }
    })().catch((e) => { if (live) setError((e as Error).message || "This paper could not be shown."); });
    return () => { live = false; stop(); };
  }, [job, form, stamp]);
  useEffect(() => { if (!got) return; const first = !came.current; came.current = true; if (!spot || (!first && !matchMedia("(min-width: 60rem)").matches)) return; const el = box.current?.querySelector<HTMLElement>(`[data-q="${spot}"]`); if (el) { const y = el.getBoundingClientRect(); if (y.top < 80 || y.bottom > innerHeight - 40) el.scrollIntoView({ block: "center" }); } }, [spot, got]);
  if (error) return <p role="alert">{error}</p>;
  if (!got) return <p className="soft">Filling in the paper…</p>;
  const said = new Set<string>();
  return <div ref={box} className="sheets" aria-label={name} role="group">{got.pages.map(([w, h], i) => <div key={i} className="sheet" style={{ aspectRatio: `${w} / ${h}` }}><canvas data-page={i + 1} role="img" aria-label={`${name}, page ${i + 1} of ${got.pages.length}`} />
    {got.places.filter((p) => p.page === i + 1).map((p) => { const first = !said.has(p.q); said.add(p.q); return <button key={`${p.x}:${p.y}`} type="button" data-q={p.q} aria-pressed={spot === p.q} tabIndex={first ? 0 : -1} aria-label={`${short[p.q]}: show the record`} onClick={() => choose(p.q)} style={{ left: `${(p.x / w) * 100}%`, top: `${(1 - (p.y + p.h) / h) * 100}%`, width: `${(p.w / w) * 100}%`, height: `${(p.h / h) * 100}%` }} />; })}</div>)}</div>;
}
