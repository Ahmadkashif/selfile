import Image from "next/image";
import Link from "next/link";
import { Carbon } from "@/client/site/carbon";
import { cite, questionById, said, sources } from "@/engine";
import { marisolAnswers } from "@/product/made-up";
import measured from "@/site/measured.json";
import { Site, Start } from "@/site/frame";

const { ninety: _n, support: _s, askSupport: _a, ...start } = marisolAnswers, n = (x: number) => x.toLocaleString("en-US");
const before = [["marriage", 9, "2026-12-28T21:12:00Z"], ["names", 2, "2026-12-28T21:04:00Z"]].map(([q, no, at]) => ({ q: String(q), n: Number(no), at: String(at), said: said(questionById.get(String(q))!, marisolAnswers[String(q)]) }));
const help = questionById.get("property")!.help[1];
export default function Page() {
  const some = measured.faults.filter((f) => ["Section 5 ticked for me, section 1 says 2 months", "Section 9 gives support, request C is empty", "6.a, seven pieces of furniture on six lines", "Section 6.a, no box ticked", "Property listed, request D empty"].includes(f.name));
  return (
    <Site>
      <section className="press"><div className="wrap"><div className="press-words"><h1>Your customer chose every box. Now you can show it.</h1><div><p className="lead">Selfile asks the questions on the court&apos;s own divorce forms, fills in the six papers, and keeps a line for every answer: what was asked, what was chosen, and when.</p><Start /></div></div>
        <p className="try">Tick a box on the white sheet. Then change your mind.</p><Carbon start={start} before={before} /></div></section>

      <section className="wrap band which"><h2>&ldquo;Which one should I check?&rdquo;</h2>
        <div><p className="lead">You know the question, and you can&apos;t answer it. So the screen doesn&apos;t either.</p><p>Beside each question it shows the court&apos;s own lines, with the form number and its date. &ldquo;I don&apos;t know&rdquo; is always a choice. It stops that question, leaves the box empty, and shows where the court says to turn.</p><p>If the customer asks you anyway, write their question down in one step. The record then shows that they asked, and that nobody chose for them.</p></div>
        <figure><blockquote cite={sources[help.from].link}>{help.words.en}</blockquote><figcaption>The court&apos;s words beside section 6.a, community property. {cite(help.from)}. <a href={sources[help.from].link}>Open it at the court</a></figcaption></figure></section>

      <section className="wrap band"><div className="two"><h2>Six months later, someone points at a box</h2><p>Touch the box. The record opens at the line behind it: the question as it stood on the screen, every choice that was offered, the one that was taken, the time, and who was at the keyboard.</p></div>
        <Image className="wide-shot" src="/shots/record.png" alt="A filled practice petition on the left with one box marked in pink, and on the right the line of the record for that box" width={1330} height={720} sizes="(max-width: 78rem) 92vw, 1200px" /></section>

      <section className="band slip-band"><div className="wrap"><div><h2>What a PDF viewer lets through</h2><p>The court&apos;s PDFs take anything you type. We spoiled good sets of papers in {measured.ways} ways, {n(measured.planted)} times in all. Selfile named {n(measured.named)}. A plain viewer names none.</p><p>They are faults we thought of, not papers a court turned away. <Link prefetch={false} href="/method">How we tested it</Link></p></div>
        <ul className="faults">{some.map((f) => <li key={f.name}><span>{f.name}</span><b>{f.named} of {f.planted}</b></li>)}</ul></div></section>

      <section className="wrap band alone"><Image src="/shots/door.png" alt="A phone with a plain page that says only: A page to fill in, and asks for a code" width={360} height={560} sizes="280px" />
        <div><h2>Some customers aren&apos;t safe at home</h2><p>The customer can answer alone, from a link. Until they type the code you tell them, the page shows no name, no office and no word about a divorce. The email says only that there is a page to fill in.</p><ul><li>The link stops by itself, and you can stop it at once.</li><li>One button takes the page off the screen.</li><li>Before it asks for an address, it shows the court&apos;s own text about keeping one private. It doesn&apos;t say who should.</li></ul><p className="small soft">The browser still remembers that it opened an address on this website. We can&apos;t change that, so the program reminds you to tell them.</p></div></section>

      <section className="wrap band narrowness"><h2>One job, done all the way</h2><dl><div><dt>It does</dt><dd>Divorce without children under 18, in Maricopa County, Arizona: the cover sheet, summons, injunction, petition, health insurance notice and creditors notice. Then the three sets to print and what to sign where.</dd></div><div><dt>It doesn&apos;t</dt><dd>Children, covenant marriage, legal separation, default papers and decree, bankruptcy, or working out an amount of support.</dd></div><div><dt>It never will</dt><dd>Say which box to choose, or fill one in by itself. There is no AI in it.</dd></div><div><dt>Not yet</dt><dd>No lawyer and no working preparer has checked it.</dd></div></dl></section>

      <section className="wrap band closing"><h2>Open three made-up customers</h2><p className="lead">One is ready to print, one is halfway through, and one has mistakes for you to find. You don&apos;t need an account.</p><Start /></section>
    </Site>
  );
}
