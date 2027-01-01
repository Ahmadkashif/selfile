import type { Metadata } from "next";
import { history } from "@/server/audit";
import { pageWorkspace } from "@/server/page";
import { clock } from "@/client/when";

const words: Record<string, string> = { "job.opened": "opened", "job.changed": "changed", "job.closed": "closed", "job.reopened": "opened again", "job.deleted": "deleted", "form.added": "added a blank form.", "form.checked": "checked a blank form.", "form.practice": "put in the practice forms.", "link.made": "made a customer's link for a", "link.renewed": "made a new customer's link for a", "link.stopped": "stopped the customer's link for a", "link.emailed": "emailed the customer's link for", "file.added": "added", "file.deleted": "deleted", "workspace.exported": "downloaded everything", "member.invited": "invited", "member.joined": "joined as", "member.role": "changed the role of", "member.left": "no longer includes", "invitation.cancelled": "cancelled the invitation to", "workspace.created": "set up", "workspace.renamed": "renamed the workspace to" };
export const metadata: Metadata = { title: "History" };

export default async function Page() {
  const ws = await pageWorkspace();
  return (
    <>
      <h1>History</h1>
      <p style={{ margin: ".5rem 0 1rem" }}>The last 200 changes by anyone in your workspace. Each job also keeps its own record of answers. Times are Arizona time.</p>
      <ul className="changes" style={{ maxWidth: "46rem" }}>{history(ws.id, { count: 200 }).map((h) => (
        <li key={h.id}><p style={{ overflowWrap: "anywhere" }}>{h.user_name} {words[h.action] ?? h.action.replace(".", " ")}{h.subject && ` ${h.subject}`}</p><small className="soft"><time dateTime={h.at}>{clock(h.at)}</time></small></li>
      ))}</ul>
    </>
  );
}
