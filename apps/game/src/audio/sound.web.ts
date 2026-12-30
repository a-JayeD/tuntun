import { Asset } from "expo-asset";
import type { Mood } from "@tuntun/engine";
import { AMBIENCE, AMBIENCE_SECONDS, MUSIC, ROLL, SFX, STEMS, type Stem } from "./files";
import { DUCK, MOODS, PLACE, type SoundEngine, type Volumes } from "./mix";

type Playing = { id: string; out: GainNode; stems: Map<Stem, GainNode>; stop(): void };
let ctx: AudioContext | null = null, buses: Record<"music" | "effects" | "ambient", GainNode> | null = null, unlocked = false, ducked = false;
let vol: Volumes = { music: 0.6, effects: 0.8, ambient: 0.6 };
let want: { track: string | null; mood: Mood | "menu"; place: string | null } = { track: null, mood: "menu", place: null };
let music: Playing | null = null, place: { id: string; out: GainNode; stop(): void } | null = null, musicGen = 0, placeGen = 0;
const cache = new Map<number, Promise<AudioBuffer>>(), last = new Map<string, number>();

function boot() {
  if (ctx) return ctx;
  ctx = new AudioContext({ latencyHint: "interactive" });
  const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -12; limit.ratio.value = 6; limit.connect(ctx.destination);
  const bus = () => { const g = ctx!.createGain(); g.gain.value = 0; g.connect(limit); return g; };
  buses = { music: bus(), effects: bus(), ambient: bus() }; level(0.05);
  return ctx;
}
const buffer = (mod: number) => { let p = cache.get(mod); if (!p) { p = fetch(Asset.fromModule(mod).uri).then((r) => r.arrayBuffer()).then((b) => boot().decodeAudioData(b)); p.catch(() => cache.delete(mod)); cache.set(mod, p); } return p; };
const glide = (g: GainNode, v: number, s: number) => { const t = ctx!.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, Math.max(0.01, s / 3)); };
function level(s = 0.3) { if (!buses) return; const d = ducked ? DUCK : { music: 1, ambient: 1, effects: 1 }; glide(buses.music, vol.music * d.music * 0.9, s); glide(buses.ambient, vol.ambient * d.ambient * 0.8, s); glide(buses.effects, vol.effects * d.effects, s); }
function loop(b: AudioBuffer, seconds: number, out: AudioNode, at: number, offset = 0) { const s = ctx!.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = ROLL / 2; s.loopEnd = ROLL / 2 + seconds; s.connect(out); s.start(at, ROLL / 2 + offset); return s; }

async function setMusic() {
  if (!unlocked || !ctx || !buses) return;
  const id = want.track;
  if (music?.id === id || (!music && !id)) { if (music) for (const [k, g] of music.stems) glide(g, MOODS[want.mood][k], 2.2); return; }
  const gen = ++musicGen, old = music; music = null;
  if (old) { glide(old.out, 0, 1.6); setTimeout(() => old.stop(), 2400); }
  const def = id ? MUSIC[id] : null; if (!def || !id) return;
  const bufs = await Promise.all(STEMS.map((s) => buffer(def.stems[s]).catch(() => null)));
  if (gen !== musicGen) return;
  const out = ctx.createGain(); out.gain.value = 0; out.connect(buses.music);
  const stems = new Map<Stem, GainNode>(), srcs: AudioBufferSourceNode[] = [], at = ctx.currentTime + 0.08;
  STEMS.forEach((s, i) => { const b = bufs[i]; if (!b) return; const g = ctx!.createGain(); g.gain.value = MOODS[want.mood][s]; g.connect(out); srcs.push(loop(b, def.seconds, g, at)); stems.set(s, g); });
  music = { id, out, stems, stop() { srcs.forEach((x) => { try { x.stop(); } catch { /* never started */ } }); out.disconnect(); } }; glide(out, 1, 2);
  // Only the current track and the menu theme stay decoded.
  for (const [k, m] of Object.entries(MUSIC)) if (k !== id && k !== "theme") for (const s of STEMS) cache.delete(m.stems[s]);
}
async function setPlace() {
  if (!unlocked || !ctx || !buses) return;
  const id = want.place ? PLACE[want.place] ?? null : null;
  if (place?.id === id || (!place && !id)) return;
  const gen = ++placeGen, old = place; place = null; if (old) { glide(old.out, 0, 1); setTimeout(() => old.stop(), 1600); }
  if (!id) return;
  const b = await buffer(AMBIENCE[id]).catch(() => null); if (!b || gen !== placeGen) return;
  const out = ctx.createGain(); out.gain.value = 0; out.connect(buses.ambient); const s = loop(b, AMBIENCE_SECONDS, out, ctx.currentTime, Math.random() * 20);
  place = { id, out, stop() { try { s.stop(); } catch { /* already */ } out.disconnect(); } }; glide(out, 1, 1.4);
}
export const sound: SoundEngine = {
  unlock() { const c = boot(); void c.resume(); if (unlocked) return; unlocked = true; void setMusic(); void setPlace(); for (const id of ["tap", "solve", "tuntun", "chirp-lo", "chirp-hi", "step", "step-run", "click", "clunk", "no"]) void buffer(SFX[id]).catch(() => {}); },
  play(id, o = {}) {
    const mod = SFX[id]; if (!mod || !unlocked || !ctx || vol.effects <= 0) return;
    const now = performance.now(); if (now - (last.get(id) ?? -1e9) < 45) return; last.set(id, now);
    void buffer(mod).then((b) => { if (performance.now() - now > 700) return; const s = ctx!.createBufferSource(), g = ctx!.createGain(), p = ctx!.createStereoPanner(); s.buffer = b; s.playbackRate.value = (o.rate ?? 1) * (id.startsWith("step") ? 0.92 + Math.random() * 0.16 : 1); g.gain.value = o.vol ?? 1; p.pan.value = o.pan ?? 0; s.connect(g).connect(p).connect(buses!.effects); s.start(); }).catch(() => {});
  },
  ui(id) { this.play(id, { vol: 0.8 }); },
  scene(track, mood, p) { if (want.track === track && want.mood === mood && want.place === p) return; want = { track, mood, place: p }; void setMusic(); void setPlace(); },
  duck(on) { if (on === ducked) return; ducked = on; level(on ? 0.15 : 0.9); },
  volumes(v) { vol = v; level(); },
  sleep(on) { if (ctx && unlocked) void (on ? ctx.suspend() : ctx.resume()); },
};
if (typeof window !== "undefined") {
  const go = () => sound.unlock();
  for (const e of ["pointerup", "keydown", "touchend"] as const) window.addEventListener(e, go, { capture: true, passive: true });
}
