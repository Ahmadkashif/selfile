export const longDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" });
/** The day in Arizona at a moment, because the papers are filed there. Arizona has no summer time. */
export const arizonaDay = (moment: string | Date) => new Date(moment).toLocaleDateString("en-CA", { timeZone: "America/Phoenix" });
