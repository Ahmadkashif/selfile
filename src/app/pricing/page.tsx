import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";
import { Site, Start } from "@/site/frame";
export const metadata: Metadata = { title: "Pricing", description: "Two plans, by the number of people in your office and the jobs you have open." };
const room = (n: number) => (n < 1000 ? `${n} MB` : `${n / 1000} GB`);
export default function Page() {
  const all = [...product.plans, product.trial];
  return <Site here="/pricing"><div className="wrap page"><h1>By the month, not by the customer</h1><p className="lead">Close a job when it&apos;s filed and it stops counting. You can still open it, read the record and print it.</p>
    <div className="scroll" tabIndex={0} role="region" aria-label="Plans"><table className="plans"><thead><tr><td />{all.map((p) => <th key={p.id} scope="col">{p.name}</th>)}</tr></thead><tbody>
      <tr className="cost"><th scope="row">Price</th>{all.map((p) => <td key={p.id}>{p.monthly ? <><b>${p.monthly}</b> a month</> : <><b>$0</b> for {product.trialDays} days, no card</>}</td>)}</tr>
      <tr><th scope="row">People</th>{all.map((p) => <td key={p.id}>{p.limits.members}</td>)}</tr><tr><th scope="row">Open jobs</th>{all.map((p) => <td key={p.id}>{p.limits["open jobs"]}</td>)}</tr><tr><th scope="row">Room for files</th>{all.map((p) => <td key={p.id}>{room(p.limits.storageMb)}</td>)}</tr>
      <tr><th scope="row">Six papers, the record, customer links</th>{all.map((p) => <td key={p.id}>Yes</td>)}</tr></tbody></table></div>
    <section className="band two"><div><h2>Before you ask</h2><h3>What happens when the trial ends?</h3><p>You can still read, print and download everything. You need a plan to add or change answers.</p><h3>Can I cancel?</h3><p>Yes, any month. Your jobs and records stay readable, and an owner can download all of them.</p><h3>What if the court changes a form?</h3><p>Selfile won&apos;t write on a version it doesn&apos;t know. We have to read the new form and add it first. That costs you nothing extra.</p></div><div><h2>Look first</h2><p>Three made-up customers open without an account.</p><Start /><p><Link prefetch={false} href="/contact">Ask us something</Link></p></div></section></div></Site>;
}
