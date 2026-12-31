import type { Metadata } from "next";
import Image from "next/image";
import { Site, Start } from "@/site/frame";
export const metadata: Metadata = { title: "How it works", description: "One job from the first question to three signed sets of papers." };
const steps: [string, string, string, string, number, number][] = [
  ["Add the court's blank forms once", "You save the six PDFs from the court's site and add them. Selfile knows each one by an exact match of the file and by its form date. If the court has changed one, it says so and writes nothing on it.", "forms", "The list of six papers, here with practice forms", 980, 480],
  ["Ask the questions", "The form's words on the left, the court's instructions beside them. Every choice starts empty. Save the answer and it becomes a line in the record. The customer can do this with you, or alone from a private link.", "question", "A question with empty choices, and the court's own lines beside it", 1240, 530],
  ["Read the notes", "Some answers leave out something the form asks for, and some don't fit together. Selfile says what is so, with the court's line and its form number. It never says which box to choose. That stays with the customer.", "notes", "Notes about the papers, each with the court's own line", 960, 620],
  ["Read it back", "You and the customer go through each question and its answer. The customer types their name: these are my answers. If one changes afterwards, they read it back again.", "readback", "A list of questions and answers, ready to read aloud", 780, 620],
  ["Print three sets", "One for the clerk, one for the other person, one for the customer. The filing sheet lists what to sign, where, and what is left to write by hand, such as Social Security numbers. The record prints too, for the customer to sign.", "print", "What is left to do, and the papers to download", 600, 620],
];
export default function Page() {
  return <Site here="/how-it-works"><div className="wrap page"><h1>From the first question to three sets of papers</h1><p className="lead">The pictures show made-up customers on practice forms, from the sample jobs.</p>
    <ol className="walk">{steps.map(([h, t, img, alt, w, k], i) => <li key={img}><div><h2>{h}</h2><p>{t}</p></div><Image src={`/shots/${img}.png`} alt={alt} width={w} height={k} sizes="(max-width: 60rem) 92vw, 780px" priority={i === 0} /></li>)}</ol>
    <section className="band closing"><h2>Go through a job yourself</h2><Start /></section></div></Site>;
}
