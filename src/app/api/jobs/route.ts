import { z } from "zod";
import type { Job } from "@/product/jobs";
import { api } from "@/server/api";
import { assertRoom } from "@/server/plans";

const New = z.object({ name: z.string().trim().min(1, "Give the job a name").max(80), lang: z.enum(["en", "es"]) });
const slim = ({ code_hash, tries, workspace_id, ...j }: Job) => ({ ...j, code: !!code_hash });
export const GET = api(({ ws }) => ({ jobs: ws.data.list<Job>("job", { desc: true }).map(slim) }));
export const POST = api(async ({ ws, body }) => {
  const given = await body(New); assertRoom(ws.id, "open jobs");
  const job = ws.data.insert<Job>("job", given); ws.record("job.opened", job.name);
  return { job: slim(job) };
});
