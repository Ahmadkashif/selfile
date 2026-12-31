import type { Edition, FormId } from "../types.ts";
import court from "./court.json" with { type: "json" };
import practice from "./practice.json" with { type: "json" };

/** Every version of a form this program knows. A file that is not one of these is not filled in. */
export const editions = [...court, ...practice] as unknown as Edition[];
export const editionOf = (sha256: string) => editions.find((e) => e.sha256 === sha256);
export const known = (form: FormId, isPractice: boolean) => editions.filter((e) => e.form === form && !!e.practice === isPractice);
