import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Board } from "@/client/job/board";
import { type Tab, tabs } from "@/client/job/tabs";
import { type Job, viewOf } from "@/product/jobs";
import { pageWorkspace } from "@/server/page";
import { getShare } from "@/server/share";

export const metadata: Metadata = { title: "Job" };
export default async function Page({ params, searchParams }: PageProps<"/app/jobs/[id]">) {
  const ws = await pageWorkspace(), job = ws.data.find<Job>("job", (await params).id), { tab } = await searchParams; if (!job) notFound();
  return <Board key={`${job.id}:${job.closed_at}`} job={{ id: job.id, name: job.name, lang: job.lang, closed: !!job.closed_at }} first={viewOf(ws.id, job)} link={getShare(ws, "job", job.id)} owner={ws.role === "owner"} tab={tabs.some(([t]) => t === tab) ? (tab as Tab) : "questions"} />;
}
