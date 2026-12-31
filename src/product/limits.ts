import { db } from "../server/db.ts";

/** How to count each limit of your own in product.config.ts. "members" and "storageMb" are counted by the kit. */
export const counters: Record<string, (workspaceId: string) => number> = {
  "open jobs": (id) => (db().prepare("select count(*) n from job where workspace_id = ? and closed_at is null").get(id) as { n: number }).n,
};
