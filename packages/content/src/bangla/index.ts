import { bangla01 } from "./ch01";
import { bangla02 } from "./ch02";
import { bangla03 } from "./ch03";
import { bangla04 } from "./ch04";
import { bangla05 } from "./ch05";
import { banglaShared } from "./common";
import { banglaPanels } from "./panels";
import { banglaThings } from "./things";
import { banglaShapes, banglaUi } from "./ui";
import { BANGLA } from "./store";
export { BANGLA, t } from "./store";
export type { Phrase } from "./common";

/**
 * The story is written once, in English. This gives the other half: everything the two players are told to do, what their
 * own characters say, the hints, the cards and forms, and every button. Narration, recordings and what other people say
 * stay in English on purpose. Two puzzles are about English letters (the torn pages and the reel) and stay as they are.
 */
for (const part of [bangla01, bangla02, bangla03, bangla04, bangla05, banglaPanels, banglaUi, banglaThings, banglaShared]) Object.assign(BANGLA, part);
export const bangla = (english: string): string => BANGLA[english] ?? BANGLA[english.charAt(0).toLowerCase() + english.slice(1)] ?? english;
/** Labels for screen readers have lost the stars that mark a stressed word, so they are looked up without them. */
let bare: Map<string, string> | null = null;
export function banglaPlain(english: string): string {
  const whole = bangla(english); if (whole !== english) return whole;
  bare ??= new Map(Object.entries(BANGLA).filter(([en]) => en.includes("*")).map(([en, bn]) => [en.replaceAll("*", ""), bn.replaceAll("*", "")]));
  return bare.get(english) ?? english;
}
const LETTERS = /[\u0980-\u09ff]/;
export const isBangla = (s: string) => LETTERS.test(s);
/** The longest start of `s`, of about `n` characters, that does not cut a joined letter in half. */
export function cut(s: string, n: number): number {
  if (n >= s.length) return s.length;
  while (n > 0 && n < s.length && (/[\p{M}\u200c\u200d]/u.test(s[n]) || s[n - 1] === "\u09cd" || s[n - 1] === "\u200d")) n++;
  return n;
}
/* Sentences with something in the middle, such as a name or a number. The most particular pattern is tried first, and the
   vague ones only take what they were made for, so that "All of it" is never read as "3 of 5". */
const COUNTED = /^ (min|h|hints|turns|coins|slips|orders|plates|guests|letters|percent|days|hours|minutes|mistakes|times|of)\b/;
const letters = (s: string) => s.replace(/\{\w+#?\}/g, "").replace(/[^A-Za-z]/g, "").length;
interface Shape { re: RegExp; names: string[]; bn: string; vague: boolean }
const SHAPES: Shape[] = Object.entries(banglaShapes).sort(([a], [b]) => letters(b) - letters(a) || Number(b.includes("#")) - Number(a.includes("#"))).map(([en, bn]) => {
  const n = letters(en), names: string[] = []; let re = "", at = 0;
  for (const m of en.matchAll(/\{(\w+)(#?)\}/g)) {
    const before = en.slice(at, m.index), after = en.slice(m.index + m[0].length); names.push(m[1]); at = m.index + m[0].length;
    re += before.replace(/[.*+?^$()|[\]\\]/g, "\\$&") + (m[2] || COUNTED.test(after) || (n < 9 && / of $/.test(before)) ? "(\\d[\\d.,:]*)" : n < 5 ? "([^.!?…“”*]{0,44}?)" : "(.*?)");
  }
  return { re: new RegExp(`^${re}${en.slice(at).replace(/[.*+?^$()|[\]\\]/g, "\\$&")}$`, "s"), names, bn, vague: n < 6 };
});
/** `keep` says which words are somebody's name and must stay as they are. */
export function banglaShape(english: string, keep: (s: string) => boolean = () => false, deep = 0): string | null {
  for (const { re, names, bn, vague } of SHAPES) {
    const m = re.exec(english); if (!m) continue;
    const said = m.slice(1).map((x) => { if (keep(x) || !/[a-z]/.test(x)) return x; const y = bangla(x); return y !== x || deep > 1 ? y : banglaShape(x, keep, deep + 1) ?? x; });
    if (vague && said.some((x, i) => x === m[i + 1] && /[a-z]/.test(x) && !keep(x))) continue;
    return names.reduce((s, n, i) => s.replaceAll(`{${n}}`, said[i]), bn);
  }
  return pieces(english, keep);
}
const LOOKS = new Set(["red", "blue", "green", "gold", "white", "black", "yellow", "violet", "copper", "thick", "thin", "cracked", "striped", "plain"]);
/** One short thing: "driftwood", "3 driftwood", "bread 2", "✓ Fire", "cracked blue boat". */
function thing(s: string, keep: (s: string) => boolean): string | null {
  if (!/[a-z]/.test(s) || keep(s)) return s;
  const [, before, core, count = "", after] = /^((?:[✓·] ?|\d+ )?)(.*?)( \d+| \(\d+\))?(\.?)$/s.exec(s)!, end = count + (after && "।"), whole = bangla(core); if (whole !== core) return before + whole + end;
  const all = core.split(" "); if (all.length < 2 || !all.slice(0, -1).every((w) => LOOKS.has(w.toLowerCase()))) return null;
  const said = all.map(bangla); return said.some((w, i) => w === all[i]) ? null : before + said.join(" ") + end;
}
/** What the screens put together from short things: "3 driftwood, 1 flint", "blue, spiky leaves, dotted". Only when every one of them is known. */
function pieces(english: string, keep: (s: string) => boolean): string | null {
  const parts = english.split(/(, | {3})/), said = parts.map((p, i) => (i % 2 ? p : thing(p, keep)));
  return said.includes(null) || said.every((p, i) => p === parts[i]) ? null : said.join("");
}
