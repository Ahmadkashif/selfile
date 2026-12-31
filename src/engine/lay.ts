import type { Edition, Mark } from "./types.ts";

// Helvetica, thousandths of the type size, from the space to the tilde.
const widths = "278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584".split(",").map(Number);
const winAnsi = /^[\x20-\x7e\xa1-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]*$/;
const wide = (c: string) => widths[c.charCodeAt(0) - 32] ?? widths[c.normalize("NFD").charCodeAt(0) - 32] ?? 1000;
export const width = (s: string, size: number) => ([...s].reduce((n, c) => n + wide(c), 0) * size) / 1000;

const SIZES = [10, 9, 8, 7], PAD = 6;
/** Parts of a form with several lines for one answer. */
const flows: [RegExp, number][] = [[/^land\.\d\.legal$/, 3], [/^ask\.other$/, 4]];
export type Line = { slot: string; text: string; size: number };
export type Unfit = { slot: string; q: string; why: "long" | "letters" };

function wrap(text: string, room: number[], size: number): string[] | null {
  const out: string[] = []; let row = "";
  for (const word of text.replace(/\s+/g, " ").trim().split(" ")) {
    const next = row ? `${row} ${word}` : word;
    if (width(next, size) <= room[out.length]) { row = next; continue; }
    if (!row) return null;
    out.push(row); row = word;
    if (out.length >= room.length || width(row, size) > room[out.length]) return null;
  }
  return [...out, row];
}
/** Puts each answer on its line at a size that can be read. What doesn't fit is left off and reported, never cut short. */
export function lay(marks: Mark[], edition: Edition): { ticks: string[]; lines: Line[]; unfit: Unfit[] } {
  const ticks: string[] = [], lines: Line[] = [], unfit: Unfit[] = [];
  for (const { slot, value, q } of marks) {
    if (value === true) { ticks.push(slot); continue; }
    if (!winAnsi.test(value.replace(/\s/g, " "))) { unfit.push({ slot, q, why: "letters" }); continue; }
    const n = flows.find(([re]) => re.test(slot))?.[1], slots = n ? Array.from({ length: n }, (_, i) => `${slot}.${i + 1}`) : [slot];
    const room = slots.map((s) => { const p = edition.slots[s]; if (!p) throw new Error(`${edition.form} has no place for ${s}`); return p[4] - PAD; });
    const size = SIZES.find((s) => wrap(value, room, s));
    if (!size) { unfit.push({ slot, q, why: "long" }); continue; }
    wrap(value, room, size)!.forEach((text, i) => lines.push({ slot: slots[i], text, size }));
  }
  return { ticks, lines, unfit };
}
