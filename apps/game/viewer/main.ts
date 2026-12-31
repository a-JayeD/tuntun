import * as THREE from "three";
import { CHAPTERS } from "@tuntun/content";
import { type ClientView, MECHANICS, createEngine } from "@tuntun/engine";
import { ACCENTS, DEFAULT_LOOK, HAIR_STYLES, OUTFITS, SKINS } from "@tuntun/protocol";
import { cast } from "../src/world/actors/cast";
import { Tuntun, crab, gull } from "../src/world/actors/creatures";
import { type Anim, type Face, Person } from "../src/world/actors/person";
import { Kit } from "../src/world/kit";
import { type Quality, uniforms } from "../src/world/materials";
import { World } from "../src/world/world";
import { Atlas } from "../src/world/atlas";
import { Studio } from "../src/world/studio";
import { decide } from "@tuntun/testkit";

/** ?atlas=3 ?studio=2 — menus.  ?cast=people|tuntun|npc — line-ups.  ?ch=1&stage=flood&role=A — a real stage.  ?ch=1&cut=c1-wave&line=3 — a cutscene line.  ?title=title */
const q = new URLSearchParams(location.search), w = window as unknown as Record<string, unknown>;
const canvas = document.getElementById("c") as HTMLCanvasElement, quality = (q.get("q") ?? "high") as Quality;
const r = new THREE.WebGLRenderer({ canvas, antialias: true });
r.setPixelRatio(1); r.setSize(innerWidth, innerHeight, false);
const looks = { p1: { name: "Ada", look: { ...DEFAULT_LOOK, hair: 2, hairColour: 3, outfit: "traveller", accent: 1, extra: 2, skin: 2 } }, p2: { name: "Bo", look: { ...DEFAULT_LOOK, hair: 1, hairColour: 0, outfit: OUTFITS[1].id, accent: 0, extra: 1, skin: 6, height: 2 } } };
let step: (dt: number) => void;
if (q.has("atlas")) { const a = new Atlas(r, quality); a.resize(innerWidth, innerHeight); const n = Number(q.get("atlas") || 1); a.set(Array.from({ length: 18 }, (_, i) => ({ number: i + 1, status: i > 4 ? "upcoming" : i + 1 < n ? "complete" : i + 1 === n ? "unlocked" : "locked", stage: null, completions: 0, bestMs: null, mistakes: null }) as never)); a.pick(n); step = (dt) => { a.update(dt); a.render(); }; }
else if (q.has("studio")) { const s = new Studio(r, quality); s.resize(innerWidth, innerHeight); s.set(q.get("studio") === "2" ? [{ look: looks.p1.look }, { look: looks.p2.look }] : [{ look: looks.p1.look }]); s.close = Number(q.get("close") ?? 0); step = (dt) => { s.update(dt); s.render(); }; }
else if (q.has("cast")) step = lineup(q.get("cast")!);
else {
  const world = new World(r, quality); w.world = world; world.resize(innerWidth, innerHeight); world.setPlayers(looks);
  const engine = createEngine({ chapters: CHAPTERS, mechanics: MECHANICS });
  if (q.has("title")) world.title(q.get("title") || "title");
  else {
    const def = CHAPTERS.find((c) => c.number === Number(q.get("ch") ?? 1))!, want = q.get("stage") ?? q.get("cut");
    const s = engine.create({ chapter: def.number, seed: 5, difficulty: "casual" });
    let state = s;
    // Let the two bots play up to the wanted beat, so what is shown is a state the real game can be in.
    const memory = {}; let pace = Number(q.get("wait") ?? 0);
    const when = (def.beats.find((b) => b.id === want) as { when?: { flag: string; is: string } } | undefined)?.when;
    for (let g = 0; g < 9000 && state.status === "playing" && (def.beats[state.beat].id !== want || pace-- > 0); g++) {
if (when && def.beats[state.beat].type === "cutscene" && (def.beats[state.beat] as { choice?: unknown }).choice && def.beats[state.beat].id !== want && state.beat >= def.beats.findIndex((b) => (b as { when?: unknown }).when) - 1) { state = { ...state, beat: def.beats.findIndex((b) => b.id === want) }; break; } // an ending the bots would not choose
      const d = decide(engine.project(state, "p1"), engine.project(state, "p2"), memory);
      try { if (d.kind === "move") engine.move(state, engine.seatOf(state, d.role), { x: d.x, z: d.z, ry: 0, anim: "run" }, 1500); else if (d.kind !== "wait") state = (d.kind === "travel" ? engine.travel(state, engine.seatOf(state, d.role), d.prop) : engine.dispatch(state, engine.seatOf(state, d.role), d.action)).state; } catch {}
      state = engine.tick(state, d.kind === "wait" ? 500 : 250).state;
    }
    const seat = engine.seatOf(state, (q.get("role") ?? "A") as "A" | "B"), line = Number(q.get("line") ?? 0);
    const view = () => { const v = engine.project(state, seat) as ClientView; if (v.cutscene) { const b = def.beats[state.beat] as any; let sc = b.scene; for (let i = 0; i <= line; i++) sc = b.lines[i]?.scene ?? sc; v.cutscene.scene = sc; v.cutscene.line = b.lines[line]; v.cutscene.index = line; for (let i = 0; i < line; i++) if (b.lines[i].cue) world.sync({ ...v, cutscene: { ...v.cutscene, line: b.lines[i], index: i } } as ClientView); } if (q.has("scene") && v.stage) { const id = q.get("scene")!, f = (v.stage as any).view?.scenes; void f; for (const k of ["p1", "p2"] as const) v.pos[k] = { ...v.pos[k], scene: id }; v.stage.scene = id; } return v; };
    const v = view(); if (q.has("set")) Object.assign(v.stage!.view as object, JSON.parse(q.get("set")!)); if (q.has("x")) { v.pos[v.seat].x = Number(q.get("x")); v.pos[v.seat].z = Number(q.get("z")); }
    world.sync(v);
    if (q.has("yaw")) world.yaw = Number(q.get("yaw"));
    w.view = v;
  }
  if (q.has("blur")) world.prefs.blur = q.get("blur") !== "0"; if (q.has("steer")) { let n = 0; const [a, b] = q.get("steer")!.split(",").map(Number); step = (dt) => { if (n++ > 10) world.steer(a, b); world.update(dt * 0.5); world.render(); w.info = world.stats(); }; } else
  step = (dt) => { world.update(dt); world.render(); w.info = world.stats(); };
}
function lineup(kind: string) {
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; r.shadowMap.enabled = true;
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#22303c");
  const cam = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 100);
  scene.add(new THREE.HemisphereLight("#a9c4d6", "#4a3828", 1.6));
  const sun = new THREE.DirectionalLight("#ffe0b0", 2.6); sun.position.set(3, 6, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); sun.shadow.normalBias = 0.03; scene.add(sun);
  const k = new Kit(1); k.disc(14, "#5a5148"); scene.add(k.build(quality));
  const all: { update(dt: number): void }[] = [];
  const put = (o: { object: THREE.Object3D; update(dt: number): void }, x: number, z: number, ry = 0) => { o.object.position.set(x, 0, z); o.object.rotation.y = ry; scene.add(o.object); all.push(o); return o; };
  if (kind === "tuntun") {
    (["idle", "happy", "curious", "scared", "sleepy", "proud", "mischief"] as const).forEach((m, i) => { const t = new Tuntun(quality); t.mood = m; t.target.set((i - 3) * 0.6, 0, 0); put(t, (i - 3) * 0.6, 0, (i - 3) * 0.12); });
    cam.position.set(0, 0.6, 5.2); cam.lookAt(0, 0.2, 0);
  } else if (kind === "npc") {
    ["orsolo", "pell", "wren", "bastian", "ilka", "sailor", "baker", "finch", "goat"].forEach((n, i) => put(cast(n, quality)!, (i - 4) * 0.95, 0, 0));
    ["receptionist", "musician", "clerk", "captain", "cook", "cat", "merchant"].forEach((n, i) => put(cast(n, quality)!, (i - 3) * 1.1, -2.2, 0));
    put(crab(quality), -3.4, 1.2); put(gull(quality), 3.6, 1).object.position.y = 1.2;
    cam.position.set(0, 2.3, 12); cam.lookAt(0, 0.9, -0.6);
  } else if (kind === "faces") {
    const from = Number(q.get("n") ?? 0), yaw = Number(q.get("ry") ?? 0.35);
    for (let i = 0; i < 4; i++) { const j = i + from, p = new Person({ look: { ...DEFAULT_LOOK, skin: (j * 3 + 1) % SKINS.length, hair: j % HAIR_STYLES.length, hairColour: j % 6, face: j % 4, outfit: OUTFITS[j % OUTFITS.length].id, accent: j % ACCENTS.length, extra: j % 6 === 1 ? 1 : 0 } }, quality); p.face = (["calm", "happy", "surprised", "sad"] as const)[i]; put(p, (i - 1.5) * 0.46, 0, i % 2 ? -yaw : yaw); }
    cam.fov = 20; cam.position.set(0, 1.62, 3.1); cam.lookAt(0, 1.53, 0); cam.updateProjectionMatrix();
  } else if (kind === "move") {
    // The same runner at eight moments of a stride, and the poses.
    const a = (q.get("a") ?? "run") as Anim, sp = a === "run" ? 5.1 : a === "walk" ? 2.4 : 1;
    for (let i = 0; i < 6; i++) { const p = new Person({ look: { ...DEFAULT_LOOK, hair: 3, outfit: OUTFITS[i % 4].id, skin: i } }, quality); p.anim = a; const o = p.object; o.rotation.y = 0.9; for (let k = 0; k < 40 + i * 3; k++) { o.position.x += Math.sin(0.9) * sp * 0.03; o.position.z += Math.cos(0.9) * sp * 0.03; p.update(0.03); } o.position.set((i - 2.5) * 1.15, 0, 0); scene.add(o); }
    cam.position.set(0, 1.3, 7.2); cam.lookAt(0, 0.95, 0); cam.fov = 26; cam.updateProjectionMatrix();
  } else {
    const anims: Anim[] = ["idle", "run", "use", "carry", "wave", "cheer", "shrug", "crouch", "sit", "point"], faces: Face[] = ["calm", "happy", "worried", "surprised", "sad"];
    for (let i = 0; i < 10; i++) {
      const p = new Person({ look: { ...DEFAULT_LOOK, skin: i % SKINS.length, hair: i % HAIR_STYLES.length, hairColour: i, face: i % 4, outfit: OUTFITS[i].id, accent: i % ACCENTS.length, extra: i % 6, build: i % 3, height: (i + 1) % 3 } }, quality);
      p.anim = anims[i]; p.face = faces[i % 5]; if (["wave", "cheer", "shrug", "point"].includes(anims[i])) { p.anim = "idle"; p.play(anims[i], 60); }
      put(p, ((i % 5) - 2) * 1.25, i < 5 ? 0.9 : -1.2, ((i % 5) - 2) * -0.1);
    }
    cam.position.set(0, 2.1, 9.4); cam.lookAt(0, 0.85, 0);
  }
  return (dt: number) => { uniforms.uTime.value += dt; for (const a of all) a.update(dt); r.render(scene, cam); w.info = { calls: r.info.render.calls, tris: r.info.render.triangles }; };
}
let last = performance.now(), n = 0;
// Software rendering is slow: keep simulated time moving at a steady rate regardless.
const frame = () => { const now = performance.now(), dt = q.has("real") ? Math.min(0.05, (now - last) / 1000) : 0.05; last = now; step(dt); w.frames = ++n; requestAnimationFrame(frame); };
frame();
