import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { CodeForm, Guest } from "@/client/guest";
import { guestView, type Job, mayAnswer, passName } from "@/product/jobs";
import { pageShare } from "@/server/page";
import { standing } from "@/server/plans";

// Nothing here may say whose page it is or what it is about: the title stays in the browser's history.
export const metadata: Metadata = { title: { absolute: "A page to fill in" }, description: "A page to fill in.", robots: "noindex, nofollow", referrer: "no-referrer", openGraph: { title: "A page to fill in", siteName: "", description: "", images: [] }, twitter: { card: "summary", title: "A page to fill in", description: "", images: [] } };
export default async function Page({ params }: PageProps<"/s/[token]">) {
  const { token } = await params, { row: job, workspaceId } = await pageShare<Job>("job", token);
  if (job.closed_at) notFound();
  if (!mayAnswer(job, (await cookies()).get(passName)?.value)) return <main className="guest door"><h1>A page to fill in</h1><CodeForm token={token} /></main>;
  if (standing(workspaceId).state === "ended") return <main className="guest door"><h1>A page to fill in</h1><p>This page can&apos;t take answers right now. Call the person who sent it.</p></main>;
  return <Guest token={token} first={guestView(workspaceId, job)} />;
}
