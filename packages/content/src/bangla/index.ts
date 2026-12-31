import { bangla01 } from "./ch01";
import { bangla02 } from "./ch02";
import { bangla03 } from "./ch03";
import { bangla04 } from "./ch04";
import { bangla05 } from "./ch05";
import { banglaShared } from "./common";
import { banglaPanels } from "./panels";
import { BANGLA } from "./store";
export { BANGLA, t } from "./store";
export type { Phrase } from "./common";

/**
 * The story is written once, in English. This gives parts of it in Bangla, with the everyday English words that people
 * mix in anyway: what the two players' characters say, the instructions and the hints. Everything a puzzle depends on
 * word for word (labels, documents, recordings, witnesses) has no entry here, so both players always read the same clue.
 */
for (const part of [bangla01, bangla02, bangla03, bangla04, bangla05, banglaPanels, banglaShared]) Object.assign(BANGLA, part);
export const bangla = (english: string): string => BANGLA[english] ?? english;
const LETTERS = /[\u0980-\u09ff]/;
export const isBangla = (s: string) => LETTERS.test(s);
/** The longest start of `s`, of about `n` characters, that does not cut a joined letter in half. */
export function cut(s: string, n: number): number {
  if (n >= s.length) return s.length;
  while (n > 0 && n < s.length && (/[\p{M}\u200c\u200d]/u.test(s[n]) || s[n - 1] === "\u09cd" || s[n - 1] === "\u200d")) n++;
  return n;
}
