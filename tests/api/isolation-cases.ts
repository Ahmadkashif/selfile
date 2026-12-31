import { pdf, type Person, upload } from "./helpers";

/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
const job = async (p: Person, tail = "") => `/api/jobs/${(await p.ok("POST", "/api/jobs", { name: "SECRET-A", lang: "en" })).job.id}${tail}`;
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", pdf))).file.id}` },
  "/api/jobs/[id]": { make: (p) => job(p), change: { name: "stolen" } },
  "/api/jobs/[id]/entries": { make: (p) => job(p, "/entries"), change: { do: "answer", question: "children", answer: { picks: ["tick"] }, keyboard: "office" } },
  "/api/jobs/[id]/link": { make: (p) => job(p, "/link"), change: { do: "make", days: 1 } },
  "/api/jobs/[id]/paper/[form]": { make: async (p) => { await p.ok("POST", "/api/court-forms/practice"); return job(p, "/paper/petition"); } },
  "/api/jobs/[id]/print": { make: (p) => job(p, "/print?what=record") },
};

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/health", "/api/sample", "/api/billing/webhook", "/api/shared/[token]", "/api/contact"];
