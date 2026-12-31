import { type Phrase, bangla, banglaPlain, banglaShape } from "@tuntun/content";
import { useSession } from "../state/session";

const known = new Map<string, string>();
/** What the players call themselves. Somebody named Star is not a তারা. */
const people = new Set<string>();
export function keepNames(...names: (string | undefined | null)[]) { for (const n of names) if (n && !people.has(n)) { people.add(n); known.clear(); } }
const isName = (s: string) => people.has(s);
/** Anything the game shows, in this player's language. What has no Bangla version stays as it is. */
export function words(english: string): string {
  if (!english || isName(english) || !useSession.getState().settings.access.bangla) return english;
  let out = known.get(english); if (out !== undefined) return out;
  // Spaces at the ends belong to the layout, not to the sentence.
  const [, a, core, z] = /^(\s*)(.*?)(\s*)$/s.exec(english)!; out = bangla(core); if (out === core) out = banglaShape(core, isName) ?? core;
  if (known.size > 4000) known.clear(); known.set(english, (out = a + out + z)); return out;
}
/** Several short things for a screen reader, each in this player's language: "Plank 3, rotten". */
export const labels = (...parts: (string | false | null | undefined)[]) => parts.filter((p): p is string => !!p).map(words).join(", ");
/** For a screen reader, which is often given two things at once: "Top left: blue boat", "Ferry book. No sailings since the storm." */
export function spoken(english: string): string {
  let whole = words(english); if (whole !== english || isName(english) || !useSession.getState().settings.access.bangla) return whole;
  whole = banglaPlain(english); if (whole !== english) return whole;
  for (const gap of [": ", ". ", ", "]) { const at = english.indexOf(gap); if (at > 0) { const said = spoken(english.slice(0, at)) + gap + spoken(english.slice(at + gap.length)); if (said !== english) return said; } }
  return english;
}
/** The same for the game's own instructions, which are known to have one. */
export const tell = (p: Phrase) => words(p);
