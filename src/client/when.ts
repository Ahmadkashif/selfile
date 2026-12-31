/** Arizona time, whatever the computer is set to: the papers are filed there. */
export const clock = (iso: string) => new Date(iso).toLocaleString("en-US", { timeZone: "America/Phoenix", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
