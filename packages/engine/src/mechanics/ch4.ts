import { other, type Mechanic, type Prop, type Role } from "../types";
import { int, mod, need, str, unknown } from "../util";
import { told } from "./story1";
import { near, type Spot } from "./ch1";

/* ------------------------------------------------------------------ 1. 8:17 (evidence) */
interface EvObj { id: string; label: string; kind: string; at: Spot; details: string[]; card: string }
interface Card { id: string; title: string; text: string }
interface Evidence { inspected: string[]; photos: string[]; filed: Record<string, string>; sealed: Record<Role, boolean>; tries: number; right: number | null; cards: string[]; done: boolean }
/** A sees the objects but not their names in the archive. B has more cards than objects, and has never seen the square. */
export const evidence: Mechanic<Evidence> = {
  kind: "evidence",
  init: (ctx) => ({ inspected: [], photos: [], filed: {}, sealed: { A: false, B: false }, tries: 0, right: null, done: false, cards: ctx.shuffle((ctx.cfg.cards as Card[]).filter((c, _i, all) => ctx.difficulty !== "casual" || (ctx.cfg.objects as EvObj[]).some((o) => o.card === c.id) || all.indexOf(c) % 2 === 0).map((c) => c.id)) }),
  act: (s, role, a, ctx) => {
    const objs = ctx.cfg.objects as EvObj[];
    if (a.type === "inspect" || a.type === "photo") {
      need(role === "A", "NOT_YOURS");
      const o = objs.find((x) => x.id === a.object);
      need(o, "BAD_ACTION");
      if (a.type === "inspect") {
        need(near(ctx, "A", o.at), "TOO_FAR");
        if (!s.inspected.includes(o.id)) s.inspected.push(o.id);
      } else {
        need(s.inspected.includes(o.id), "LOOK_FIRST", "Look at it properly before you photograph it.");
        need(!s.photos.includes(o.id), "ALREADY_DONE");
        s.photos.push(o.id);
        ctx.contribute("A", `photo-${o.id}`);
        ctx.fx({ t: "sfx", id: "shutter" });
      }
    } else if (a.type === "file") {
      need(role === "B", "NOT_YOURS");
      const photo = str(a, "photo", s.photos);
      const card = str(a, "card", s.cards);
      for (const k of Object.keys(s.filed)) if (s.filed[k] === card) delete s.filed[k];
      s.filed[photo] = card;
      s.sealed = { A: false, B: false };
      ctx.contribute("B", `file-${photo}`);
      ctx.fx({ t: "sfx", id: "paper" });
    } else if (a.type === "seal") {
      need(Object.keys(s.filed).length === objs.length, "INCOMPLETE", "Every photograph needs a card.");
      s.sealed[role] = true;
      if (s.sealed.A && s.sealed.B) {
        s.tries++;
        s.right = objs.filter((o) => s.filed[o.id] === o.card).length;
        s.sealed = { A: false, B: false };
        if (s.right === objs.length) s.done = true;
        else {
          ctx.mistake();
          ctx.fx({ t: "sfx", id: "thud" });
          ctx.fx({ t: "toast", text: `The board does not hold together. ${s.right} of ${objs.length} threads pull tight.`, tone: "bad" });
        }
      } else ctx.fx({ t: "toast", text: "Your partner is ready to close the board. Are you?", tone: "info", to: other(role) });
    } else unknown(a);
  },
  view: (s, role, ctx) => {
    const objs = ctx.cfg.objects as EvObj[];
    const cards = ctx.cfg.cards as Card[];
    const common = { total: objs.length, sealed: s.sealed, right: s.right, tries: s.tries, filedCount: Object.keys(s.filed).length };
    return role === "A"
      ? { ...common, objects: objs.map((o) => ({ id: o.id, label: o.label, kind: o.kind, seen: s.inspected.includes(o.id), details: s.inspected.includes(o.id) ? o.details : [], photo: s.photos.includes(o.id), filedAs: s.filed[o.id] ? cards.find((c) => c.id === s.filed[o.id])!.title : null })) }
      : { ...common, photos: s.photos.map((id) => { const i = objs.findIndex((o) => o.id === id); return { id, n: i + 1, label: `Photograph ${s.photos.indexOf(id) + 1}`, card: s.filed[id] ?? null }; }), cards: s.cards.map((id) => cards.find((c) => c.id === id)!) };
  },
  props: (s, role, ctx, base) => (role === "B" ? base : [...base, ...(ctx.cfg.objects as EvObj[]).map((o): Prop => ({ id: `ev-${o.id}`, kind: `ev-${o.kind}`, x: o.at[0], z: o.at[1], label: s.inspected.includes(o.id) ? `Look again: ${o.label}` : o.label, act: s.inspected.includes(o.id) ? undefined : { type: "inspect", object: o.id }, opens: "main", look: { photo: s.photos.includes(o.id) } }))]),
  solved: (s) => s.done,
};

/* ------------------------------------------------------------------ 2. What They Said */
interface Witness { id: string; name: string; at: Spot; look: string; intro: string; questions: { q: string; id: string; says: string }[] }
interface RecordCard { id: string; drawer: string; title: string; text: string }
interface Pair { statement: string; record: string; reveal: string }
interface Contradict { heard: string[]; pulled: string[]; table: { A: string | null; B: string | null }; found: string[]; wrong: number }
/** A collects what people say; B collects what was written down. Only together can they catch the difference. */
export const contradict: Mechanic<Contradict> = {
  kind: "contradict",
  init: () => ({ heard: [], pulled: [], table: { A: null, B: null }, found: [], wrong: 0 }),
  act: (s, role, a, ctx) => {
    const ws = ctx.cfg.witnesses as Witness[];
    const rs = ctx.cfg.records as RecordCard[];
    const pairs = ctx.cfg.pairs as Pair[];
    if (a.type === "ask") {
      need(role === "A", "NOT_YOURS");
      const w = ws.find((x) => x.id === a.witness);
      const q = w?.questions.find((x) => x.id === a.question);
      need(w && q, "BAD_ACTION");
      need(near(ctx, "A", w.at, 2.6), "TOO_FAR");
      if (!s.heard.includes(q.id)) s.heard.push(q.id);
      ctx.contribute("A", `ask-${w.id}`);
      ctx.fx({ t: "sfx", id: "click", to: "A" });
      ctx.fx({ t: "bubble", who: w.id, text: q.says, to: "A" });
    } else if (a.type === "drawer") {
      need(role === "B", "NOT_YOURS");
      const d = str(a, "name", [...new Set(rs.map((r) => r.drawer))]);
      if (!s.pulled.includes(d)) s.pulled.push(d);
      ctx.fx({ t: "sfx", id: "drawer", to: "B" });
    } else if (a.type === "present") {
      if (role === "A") s.table.A = str(a, "id", s.heard);
      else s.table.B = str(a, "id", rs.filter((r) => s.pulled.includes(r.drawer)).map((r) => r.id));
      ctx.fx({ t: "sfx", id: "paper" });
      const { A, B } = s.table;
      if (!A || !B) return;
      s.table = { A: null, B: null };
      const p = pairs.find((x) => x.statement === A && x.record === B);
      if (p && !s.found.includes(A)) {
        s.found.push(A);
        ctx.contribute("A", `contradiction-${A}`);
        ctx.contribute("B", `contradiction-${A}`);
        ctx.fx({ t: "sfx", id: "discover" });
        ctx.fx({ t: "toast", text: p.reveal, tone: "good" });
      } else {
        s.wrong++;
        ctx.mistake();
        ctx.fx({ t: "sfx", id: "thud" });
        const who = ws.find((w) => w.questions.some((q) => q.id === A));
        ctx.fx({ t: "bubble", who: who?.id ?? "A", text: who?.id === "cat" ? "…mrow. (The cat denies everything. The cat has a document under it.)" : ctx.pick(["Those two things can both be true, detective.", "Sorry, what were we talking about?", "I had a point. It was here a moment ago."]) });
      }
    } else unknown(a);
  },
  view: (s, role, ctx) => {
    const ws = ctx.cfg.witnesses as Witness[];
    const rs = ctx.cfg.records as RecordCard[];
    const pairs = ctx.cfg.pairs as Pair[];
    const common = { found: s.found.length, total: pairs.length, reveals: pairs.filter((p) => s.found.includes(p.statement)).map((p) => p.reveal), mine: s.table[role], partnerReady: s.table[other(role)] !== null };
    if (role === "B") return { ...common, drawers: [...new Set(rs.map((r) => r.drawer))].map((name) => ({ name, open: s.pulled.includes(name), records: s.pulled.includes(name) ? rs.filter((r) => r.drawer === name).map(({ id, title, text }) => ({ id, title, text })) : [] })) };
    const at = ws.find((w) => near(ctx, "A", w.at, 2.6));
    return { ...common, at: at ? { id: at.id, name: at.name, look: at.look, intro: at.intro, questions: at.questions.map((q) => ({ id: q.id, q: q.q, asked: s.heard.includes(q.id) })) } : null, notes: ws.flatMap((w) => w.questions.filter((q) => s.heard.includes(q.id)).map((q) => ({ id: q.id, who: w.name, says: q.says, used: s.found.includes(q.id) }))) };
  },
  props: (_s, role, ctx, base) => (role === "B" ? base : [...base, ...(ctx.cfg.witnesses as Witness[]).map((w): Prop => ({ id: `w-${w.id}`, kind: "witness", x: w.at[0], z: w.at[1], label: `Talk to ${w.name}`, opens: "main", look: { who: w.look, id: w.id } }))]),
  solved: (s) => s.found.length >= 3,
};

/* ------------------------------------------------------------------ 3. The Shape of the Hour */
interface TLCard { id: string; owner: Role; title: string; text: string }
interface Timeline { slots: (string | null)[]; ready: Record<Role, boolean>; tries: number; right: number | null; done: boolean }
/** Eight moments, four each. Every card only makes sense relative to one your partner is holding. */
export const timeline: Mechanic<Timeline> = {
  kind: "timeline",
  init: (ctx) => ({ slots: (ctx.cfg.order as string[]).map(() => null), ready: { A: false, B: false }, tries: 0, right: null, done: false }),
  act: (s, role, a, ctx) => {
    const cards = ctx.cfg.cards as TLCard[];
    if (a.type === "place") {
      const c = cards.find((x) => x.id === a.card);
      need(c && c.owner === role, "NOT_YOURS");
      const slot = int(a, "slot", -1, s.slots.length - 1);
      const from = s.slots.indexOf(c.id);
      if (from >= 0) s.slots[from] = null;
      if (slot >= 0) {
        const there = cards.find((x) => x.id === s.slots[slot]);
        need(!there || there.owner === role, "TAKEN", "Your partner's card is there. Ask them to move it.");
        s.slots[slot] = c.id;
      }
      s.ready = { A: false, B: false };
      ctx.fx({ t: "sfx", id: "paper" });
    } else if (a.type === "ready") {
      need(s.slots.every((x) => x !== null), "INCOMPLETE", "The hour still has holes in it.");
      s.ready[role] = true;
      if (!s.ready.A || !s.ready.B) return;
      s.ready = { A: false, B: false };
      s.tries++;
      s.right = s.slots.filter((c, i) => c === ctx.cfg.order[i]).length;
      ctx.contribute("A", "timeline");
      ctx.contribute("B", "timeline");
      if (s.right === s.slots.length) s.done = true;
      else {
        ctx.mistake();
        ctx.fx({ t: "sfx", id: "thud" });
        ctx.fx({ t: "toast", text: `${told(ctx, "wrong", "The clock hands twitch, and stop.")} ${s.right} moment${s.right === 1 ? " is" : "s are"} in the right place.`, tone: "bad" });
      }
    } else unknown(a);
  },
  view: (s, role, ctx) => {
    const cards = ctx.cfg.cards as TLCard[];
    return { mine: cards.filter((c) => c.owner === role).map(({ id, title, text }) => ({ id, title, text, slot: s.slots.indexOf(id) })), slots: s.slots.map((id) => (id ? { id, title: cards.find((c) => c.id === id)!.title, mine: cards.find((c) => c.id === id)!.owner === role } : null)), ready: s.ready[role], partnerReady: s.ready[other(role)], right: s.right, tries: s.tries };
  },
  solved: (s) => s.done,
};

/* ------------------------------------------------------------------ 4. The Reel */
export const ALPHABET = "ABCDEFGHIKLMNOPRSTUVWY";
/** Every letter is a run of low and high tones; the wheel offsets which run means which letter. */
const CODES = (() => {
  const out: string[] = [];
  for (let len = 2; out.length < ALPHABET.length; len++) for (let i = 0; i < 1 << len && out.length < ALPHABET.length; i++) out.push(i.toString(2).padStart(len, "0"));
  return out;
})();
interface Reel { word: string; offset: number; wheel: number; note: { a: number; b: number }; tries: number; done: boolean }
/** B hears the tones and has a scrap of the engineer's note; A has the wheel, and has to be told where to set it. */
export const reel: Mechanic<Reel> = {
  kind: "reel",
  init: (ctx) => {
    const a = ctx.int(9, 17), b = ctx.int(2, 8);
    return { word: ctx.pick(ctx.cfg.words as string[]), offset: a - b, note: { a, b }, wheel: 0, tries: 0, done: false };
  },
  act: (s, role, a, ctx) => {
    if (a.type === "wheel") {
      need(role === "A", "NOT_YOURS");
      s.wheel = int(a, "value", 0, ALPHABET.length - 1);
      ctx.contribute("A", "wheel");
      ctx.fx({ t: "sfx", id: "ratchet", to: "A" });
    } else if (a.type === "word") {
      need(role === "B", "NOT_YOURS");
      s.tries++;
      if (str(a, "text").trim().toUpperCase() === s.word) {
        s.done = true;
        ctx.contribute("B", "decode");
        ctx.fx({ t: "sfx", id: "discover" });
      } else {
        ctx.mistake();
        ctx.fx({ t: "sfx", id: "thud" });
        ctx.tuntun("mischief", "TUN! (it has pressed ‘rewind’. it has also pressed ‘loud’)");
        ctx.fx({ t: "toast", text: "The reel crackles: “…not the word, dear.”", tone: "bad" });
      }
    } else unknown(a);
  },
  view: (s, role) =>
    role === "A"
      ? { wheel: s.wheel, letters: ALPHABET.length, table: CODES.map((code, i) => ({ code, letter: ALPHABET[mod(i + s.wheel, ALPHABET.length)] })) }
      : { groups: [...s.word].map((ch) => CODES[mod(ALPHABET.indexOf(ch) - s.offset, ALPHABET.length)]), note: s.note, length: s.word.length, tries: s.tries },
  solved: (s) => s.done,
};

/* ------------------------------------------------------------------ 5. Say It at the Same Time */
interface Question { id: string; prompt: string; options: { id: string; label: string }[]; answer: string }
interface Theory { votes: Record<Role, Record<string, string>>; locked: Record<Role, boolean>; tries: number; last: { agree: string[]; right: boolean } | null; done: boolean }
/** Secret ballots. You must reach the same conclusion separately, and it must be the true one. */
export const theory: Mechanic<Theory> = {
  kind: "theory",
  init: () => ({ votes: { A: {}, B: {} }, locked: { A: false, B: false }, tries: 0, last: null, done: false }),
  act: (s, role, a, ctx) => {
    const qs = ctx.cfg.questions as Question[];
    if (a.type === "think") {
      const q = qs.find((x) => x.id === a.question);
      need(q, "BAD_ACTION");
      s.votes[role][q.id] = str(a, "option", q.options.map((o) => o.id));
      s.locked[role] = false;
    } else if (a.type === "lock") {
      need(qs.every((q) => s.votes[role][q.id]), "INCOMPLETE", "Answer every question first.");
      s.locked[role] = true;
      ctx.fx({ t: "sfx", id: "clunk" });
      if (!s.locked.A || !s.locked.B) return;
      s.tries++;
      s.locked = { A: false, B: false };
      const agree = qs.filter((q) => s.votes.A[q.id] === s.votes.B[q.id]).map((q) => q.id);
      const right = agree.length === qs.length && qs.every((q) => s.votes.A[q.id] === q.answer);
      s.last = { agree, right };
      if (agree.length === qs.length) {
        ctx.contribute("A", "theory");
        ctx.contribute("B", "theory");
      }
      if (right) s.done = true;
      else {
        ctx.mistake();
        ctx.fx({ t: "sfx", id: agree.length === qs.length ? "clatter" : "thud" });
        ctx.fx({ t: "toast", text: agree.length === qs.length ? ctx.cfg.wrongRoom[(s.tries - 1) % ctx.cfg.wrongRoom.length] : `You agree on ${agree.length} of ${qs.length}. Compare what you know.`, tone: "bad" });
      }
    } else unknown(a);
  },
  view: (s, role, ctx) => ({ questions: (ctx.cfg.questions as Question[]).map(({ id, prompt, options }) => ({ id, prompt, options, mine: s.votes[role][id] ?? null, agreed: s.last ? s.last.agree.includes(id) : null })), clues: ctx.cfg.clues[role], locked: s.locked[role], partnerLocked: s.locked[other(role)], tries: s.tries }),
  solved: (s) => s.done,
};

/* ------------------------------------------------------------------ 6. The Clock Beneath the Clock */
interface Clockwork { dials: number[]; target: number[]; levers: number[][]; phase: "set" | "hold" | "done"; held: Partial<Record<Role, number>>; pulls: number }
/** Four levers, three dials, every lever moves more than one thing. You see what your partner's levers do; they see yours. */
export const clockwork: Mechanic<Clockwork> = {
  kind: "clockwork",
  tickMs: 500,
  init: (ctx) => {
    const levers = ctx.shuffle([[1, 0, 2], [0, 1, 1], [1, 1, 0], [2, 0, 1], [0, 2, 1]]).slice(0, 4);
    const target = [8, 1, 7];
    const dials = [...target];
    const n = { casual: 1, adventure: 2, challenge: 4 }[ctx.difficulty];
    do {
      levers.forEach((l) => { const k = ctx.int(0, n) * (ctx.rand() < 0.5 ? -1 : 1); l.forEach((v, d) => (dials[d] = mod(dials[d] + v * k, 12))); });
    } while (dials.every((v, i) => v === target[i]));
    return { dials, target, levers, phase: "set", held: {}, pulls: 0 };
  },
  act: (s, role, a, ctx) => {
    if (a.type === "pull") {
      need(s.phase === "set", "NOT_NOW");
      const l = int(a, "lever", 0, 3);
      need((l < 2) === (role === "A"), "NOT_YOURS");
      const dir = int(a, "dir", -1, 1);
      need(dir !== 0, "BAD_ACTION");
      s.levers[l].forEach((v, d) => (s.dials[d] = mod(s.dials[d] + v * dir, 12)));
      s.pulls++;
      ctx.contribute(role, `lever-${l}`);
      ctx.fx({ t: "sfx", id: "gear" });
      if (s.dials.every((v, i) => v === s.target[i])) {
        s.phase = "hold";
        ctx.fx({ t: "sfx", id: "bell" });
        ctx.fx({ t: "toast", text: "Eight. Seventeen. The mechanism unlocks — hold both keys, together, and do not let go.", tone: "good" });
      }
    } else if (a.type === "key") {
      need(s.phase === "hold", "NOT_NOW");
      if (a.on === true) s.held[role] = ctx.gt; else delete s.held[role];
    } else unknown(a);
  },
  tick: (s, _dt, ctx) => {
    if (s.phase === "hold" && s.held.A !== undefined && s.held.B !== undefined && ctx.gt - Math.max(s.held.A, s.held.B) >= 2500) {
      s.phase = "done";
      ctx.contribute("A", "key");
      ctx.contribute("B", "key");
      ctx.fx({ t: "sfx", id: "bell" });
    }
  },
  view: (s, role) =>
    role === "A"
      ? { phase: s.phase, dials: [s.dials[0], s.dials[1], null], target: [null, null, s.target[2]], plates: [null, null, s.levers[2], s.levers[3]], mine: [0, 1], held: s.held.A !== undefined, partnerHeld: s.held.B !== undefined }
      : { phase: s.phase, dials: [null, null, s.dials[2]], target: [s.target[0], s.target[1], null], plates: [s.levers[0], s.levers[1], null, null], mine: [2, 3], held: s.held.B !== undefined, partnerHeld: s.held.A !== undefined },
  solved: (s) => s.phase === "done",
};
