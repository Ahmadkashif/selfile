import type { Metadata } from "next";
import Link from "next/link";
import { Site } from "@/site/frame";
export const metadata: Metadata = { title: "Privacy", description: "What Selfile keeps, why, and how to remove it." };
export default function Page() {
  return <Site><div className="wrap page prose"><h1>Privacy</h1><p>A job holds a person&apos;s marriage, address, money and plans to leave. For some people it is dangerous if the wrong person sees it. This is what we keep and what we do with it.</p>
    <h2>What we keep</h2><ul><li>Your name, email address and a scrambled form of your password.</li><li>The answers in each job and the record of them, with times and who was at the keyboard.</li><li>The blank forms and files you add.</li><li>A history of who changed what in your workspace.</li><li>The network address behind a request, for a short time, to stop people guessing passwords and codes.</li></ul>
    <h2>What we leave out</h2><p>There is no box for a Social Security number. The customer writes it on the paper by hand. A job&apos;s name can be a file number.</p>
    <h2>The customer&apos;s link</h2><ul><li>The page&apos;s address, title and email carry no name and no word about a divorce.</li><li>It opens only with a code, stops by itself, and your office can stop it at once.</li><li>Addresses, phone numbers and workplaces that were already given are not shown again on that page.</li><li>The customer&apos;s browser and email still remember that they opened or got a link to this website. We can&apos;t change that.</li></ul>
    <h2>What we don&apos;t do</h2><ul><li>We don&apos;t send anything to the court, to the other person, or to anyone else.</li><li>We don&apos;t sell or share jobs, or use them to train anything.</li><li>We don&apos;t use advertising or tracking cookies. One cookie keeps you signed in, and one remembers a code on the customer&apos;s page.</li></ul>
    <h2>Who else handles it</h2><p>If you pay, Stripe handles the card and we never see its number. An email provider delivers messages such as password resets, and a customer&apos;s link if you send it by email.</p>
    <h2>Removing it</h2><p>An owner can delete a job, and its record goes with it. Owners can download or delete a whole workspace under Settings. You can delete your account under Account. The sample workspace is deleted after 24 hours. If you are a customer of a preparer, ask that office first. You can also <Link prefetch={false} href="/contact">write to us</Link>.</p></div></Site>;
}
