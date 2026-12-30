import type { Mood } from "@tuntun/engine";
import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from "expo-audio";
import { AMBIENCE, MUSIC, SFX, STEMS, type Stem } from "./files";
import { DUCK, MOODS, PLACE, type SoundEngine, type Volumes } from "./mix";

/** Phones: one looping player per layer, with volumes moved a little at a time. */
interface Loop { p: AudioPlayer; now: number; want: number; bus: "music" | "ambient"; dying: boolean }
const loops = new Set<Loop>(), shots = new Map<string, AudioPlayer[]>(), last = new Map<string, number>();
let vol: Volumes = { music: 0.6, effects: 0.8, ambient: 0.6 }, ducked = false, asleep = false, timer: ReturnType<typeof setInterval> | null = null;
let track: { id: string; stems: Map<Stem, Loop> } | null = null, place: { id: string; l: Loop } | null = null, duckNow = 1;

void setAudioModeAsync({ playsInSilentMode: true, interruptionMode: "mixWithOthers", shouldPlayInBackground: false }).catch(() => {});
function start(mod: number, bus: Loop["bus"], want: number): Loop { const p = createAudioPlayer(mod); p.loop = true; p.volume = 0; const l: Loop = { p, now: 0, want, bus, dying: false }; loops.add(l); if (!asleep) p.play(); timer ??= setInterval(step, 60); return l; }
const fade = (l: Loop) => { l.want = 0; l.dying = true; };
function step() {
  duckNow += ((ducked ? DUCK.music : 1) - duckNow) * (ducked ? 0.35 : 0.08);
  for (const l of loops) {
    l.now += (l.want - l.now) * 0.05;
    const v = Math.max(0, Math.min(1, l.now * vol[l.bus] * duckNow)); if (Math.abs(l.p.volume - v) > 0.004) l.p.volume = v;
    if (l.dying && l.now < 0.01) { l.p.remove(); loops.delete(l); }
  }
}
export const sound: SoundEngine = {
  unlock() {},
  play(id, o = {}) {
    const mod = SFX[id]; if (!mod || vol.effects <= 0 || asleep) return;
    const now = Date.now(); if (now - (last.get(id) ?? 0) < 60) return; last.set(id, now);
    const pool = shots.get(id) ?? []; let p = pool.find((x) => !x.playing);
    if (!p) { if (pool.length >= 3) p = pool[0]; else { p = createAudioPlayer(mod); pool.push(p); shots.set(id, pool); } }
    p.volume = Math.min(1, (o.vol ?? 1) * vol.effects * (ducked ? DUCK.effects : 1)); if (o.rate) p.setPlaybackRate(o.rate);
    void p.seekTo(0).then(() => p!.play()).catch(() => {});
  },
  ui(id) { this.play(id, { vol: 0.8 }); },
  scene(id, mood: Mood | "menu", where) {
    if (track?.id !== id) { if (track) for (const l of track.stems.values()) fade(l); track = id && MUSIC[id] ? { id, stems: new Map(STEMS.map((s) => [s, start(MUSIC[id].stems[s], "music", 0)])) } : null; }
    if (track) for (const [s, l] of track.stems) l.want = MOODS[mood][s];
    const pl = where ? PLACE[where] ?? null : null;
    if (place?.id !== pl) { if (place) fade(place.l); place = pl ? { id: pl, l: start(AMBIENCE[pl], "ambient", 0.8) } : null; }
  },
  duck(on) { ducked = on; }, volumes(v) { vol = v; },
  sleep(on) { asleep = on; for (const l of loops) if (on) l.p.pause(); else l.p.play(); },
};
