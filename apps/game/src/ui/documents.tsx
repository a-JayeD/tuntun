import { ACHIEVEMENTS, CHAPTERS, JOURNAL, KEEPSAKES } from "@tuntun/content";
import { useState } from "react";
import { View } from "react-native";
import { words } from "../lib/words";
import { Icon } from "./icons";
import { Paper, Pick, Row, T } from "./kit";
import { C, useSpace } from "./theme";

const KIND = { clue: "Clue", message: "Message", memory: "Memory", summary: "What happened" } as const;
/** Everything the pair have found out, written down where it belongs. */
export function Journal({ ids, chapter }: { ids: string[]; chapter?: number }) {
  const have = JOURNAL.filter((j) => ids.includes(j.id)), chapters = [...new Set(have.map((j) => j.chapter))], [n, setN] = useState(chapter && chapters.includes(chapter) ? chapter : chapters.at(-1) ?? 1), { w } = useSpace();
  if (!have.length) return <T color={C.mute}>Nothing written yet. Clues, letters and memories will collect here as you find them.</T>;
  return (
    <View style={{ gap: 14 }}>
      {chapters.length > 1 ? <Pick<number> label="" small value={n} onChange={setN} options={chapters.map((c) => ({ value: c, label: w < 500 ? `${c}` : `Chapter ${c}` }))} /> : null}
      {have.filter((j) => j.chapter === n).map((j, i) => <Paper key={j.id} tilt={[-0.5, 0.35, -0.2, 0.5][i % 4]}><T size={14} face="bold" color={C.inkSoft}>{KIND[j.kind as keyof typeof KIND] ?? "Note"}</T><T face="found" size={22} color={C.ink} style={{ marginBottom: 6 }}>{j.title}</T><T face={j.kind === "message" ? "hand" : "found"} size={17.5} lh={1.45} color={C.ink}>{j.text}</T></Paper>)}
    </View>
  );
}
export function Keepsakes({ ids, chapter }: { ids: string[]; chapter?: number }) {
  const list = KEEPSAKES.filter((k) => !chapter || k.chapter === chapter);
  return (
    <View style={{ gap: 10 }}>{list.map((k) => { const got = ids.includes(k.id); return (
      <Row key={k.id} gap={13} style={{ alignItems: "flex-start", padding: 12, borderRadius: 13, borderWidth: 1, borderStyle: got ? "solid" : "dashed", borderColor: got ? C.brass : "rgba(214,226,232,0.2)" }}>
        <View style={{ width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: got ? "rgba(217,164,65,0.2)" : "#14283a" }}><Icon name={got ? "star" : "lock"} size={20} color={got ? C.lamp : C.dim} /></View>
        <View style={{ flex: 1 }}><T face="bold">{got ? k.name : "Still hidden"}</T><T size={15.5} color={C.mute}>{got ? k.text : `Somewhere in “${CHAPTERS.find((c) => c.number === k.chapter)?.title ?? "a later chapter"}”. One of you gets the clue, the other has to look.`}</T></View>
      </Row>); })}</View>
  );
}
export function Achievements({ ids }: { ids: string[] }) {
  return <View style={{ gap: 9 }}>{ACHIEVEMENTS.map((a) => { const got = ids.includes(a.id); return <Row key={a.id} gap={12} style={{ opacity: got ? 1 : 0.55 }}><Icon name={got ? "star" : "lock"} size={21} color={got ? C.lamp : C.dim} /><View style={{ flex: 1 }}><T face="bold">{a.name}</T><T size={15.5} color={C.mute}>{a.text}</T></View></Row>; })}</View>;
}
/** Choices are remembered by id; this finds the words that were on the button. */
export function choiceText(id: string, option: string): { chapter: number; prompt: string; label: string } | null {
  for (const c of CHAPTERS) for (const b of c.beats) if (b.type === "cutscene" && b.choice?.id === id) { const o = b.choice.options.find((x) => x.id === option); return o ? { chapter: c.number, prompt: words(b.choice.prompt), label: words(o.label) } : null; }
  return null;
}
