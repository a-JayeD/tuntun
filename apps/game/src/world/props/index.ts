import * as THREE from "three";
import type { Prop } from "@tuntun/engine";
import type { Actor } from "../actors/cast";
import type { Live } from "../builder";
import { Kit, type At } from "../kit";
import { type Quality, glow } from "../materials";
import { ch1 } from "./ch1";
import { ch2 } from "./ch2";
import { ch3 } from "./ch3";
import { ch4 } from "./ch4";
import { ch5 } from "./ch5";
import { story } from "./story";

/** What a prop model may use while it is being built. */
export interface Make {
  k: Kit; q: Quality; p: Prop; object: THREE.Group;
  piece(a: At, make: (k: Kit) => void, parent?: THREE.Object3D): THREE.Group;
  glow(c: string, size: number, a: At, opacity?: number): THREE.Sprite;
  every(f: (l: Live, look: Record<string, any>) => void): void;
  /** Someone who belongs to this prop. Pass null when they leave. */
  actor(a: Actor | null, id: string): void;
}
export interface PropDef { r: number; h: number; make(m: Make): void }
export type PropSet = Record<string, PropDef>;
export interface BuiltProp { key: string; prop: Prop; object: THREE.Group; radius: number; height: number; usable: boolean; actor: Actor | null; actorId: string | null; update(l: Live): void }

const SET: PropSet = { ...ch1, ...ch2, ...ch3, ...ch4, ...ch5, ...story };
export const PROP_KINDS = Object.keys(SET);
export function buildProp(prop: Prop, q: Quality, key: string): BuiltProp {
  const def = SET[prop.kind] ?? SET.crate;
  if (!SET[prop.kind]) console.warn(`No model for prop kind "${prop.kind}"`);
  const object = new THREE.Group(), k = new Kit(Math.round(prop.x * 131 + prop.z * 57) + 11), ticks: ((l: Live, look: Record<string, any>) => void)[] = [];
  object.position.set(prop.x, 0, prop.z); object.rotation.y = prop.ry ?? 0;
  const out: BuiltProp = {
    key, prop, object, radius: def.r, height: def.h, actor: null, actorId: null,
    get usable() { return !out.prop.disabled && !!(out.prop.opens || out.prop.act || out.prop.goto); },
    update: (l) => { for (const f of ticks) f(l, (out.prop.look ?? {}) as Record<string, any>); out.actor?.update(l.dt); },
  };
  const m: Make = {
    k, q, p: prop, object,
    piece(a, make, parent = object) { const kk = new Kit(Math.round((a.x ?? 0) * 53 + (a.y ?? 0) * 17) + 3), g = new THREE.Group(); make(kk); g.add(kk.build(q)); g.position.set(a.x ?? 0, a.y ?? 0, a.z ?? 0); g.rotation.set(a.rx ?? 0, a.ry ?? 0, a.rz ?? 0, "YXZ"); if (a.s) g.scale.setScalar(a.s); parent.add(g); return g; },
    glow(c, size, a, opacity = 0.6) { const s = glow(c, size, opacity); s.position.set(a.x ?? 0, a.y ?? 0, a.z ?? 0); object.add(s); return s; },
    every: (f) => void ticks.push(f),
    actor(a, id) { if (out.actor && out.actor !== a) { object.remove(out.actor.object); out.actor.free(); } out.actor = a; out.actorId = a ? id : null; if (a) object.add(a.object); },
  };
  def.make(m);
  object.add(k.build(q));
  return out;
}
