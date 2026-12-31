import type { Agent } from "node:https";
import WebSocket from "ws";
import type { Action, ClientView, Fx, Seat } from "@tuntun/engine";
import { PROTOCOL, applyView, type ChapterResult, type ClientMsg, type LobbyState, type Me, type ServerMsg } from "@tuntun/protocol";
import { decide, type Memory } from "@tuntun/testkit";

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Sequenced = Extract<ClientMsg, { seq: number }>;
type Unsequenced<T> = T extends unknown ? Omit<T, "seq"> : never;
export type Ack = Extract<ServerMsg, { t: "ACK" }>;

/** A headless client that speaks the public API and nothing else. */
export class Player {
  me!: Me; token!: string; seat!: Seat;
  ws: WebSocket | null = null;
  view: ClientView | null = null;
  lobby: LobbyState | null = null;
  result: ChapterResult | null = null;
  resume = ""; seq = 0; paused = false; closeCode = 0;
  log: ServerMsg[] = [];
  fx: Fx[] = [];
  /** How to reach a published game from behind a proxy. */
  static agent?: Agent;
  private acks = new Map<number, (a: Ack) => void>();
  constructor(public base: string) {}

  async api<T = any>(method: string, path: string, body?: unknown): Promise<{ status: number; data: T }> {
    const res = await fetch(`${this.base}/api${path}`, { method, headers: { "content-type": "application/json", "x-tuntun-client": "native", ...(this.token ? { authorization: `Bearer ${this.token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: res.status, data: (await res.json()) as T };
  }
  static async guest(base: string, name: string) {
    const p = new Player(base);
    const { data } = await p.api("POST", "/auth/guest", { name });
    p.me = data.me; p.token = data.token;
    return p;
  }
  async ticket(duoId: string) { return this.api<{ ticket: string }>("POST", `/duos/${duoId}/ticket`); }
  async join(duoId: string, ticket?: string) {
    const tk = ticket ?? (await this.ticket(duoId)).data.ticket;
    await this.open(duoId, tk);
  }
  open(duoId: string, ticket: string) {
    return new Promise<void>((ok, no) => {
      const ws = new WebSocket(`${this.base.replace("http", "ws")}/api/room/${duoId}?ticket=${ticket}`, { agent: Player.agent });
      this.ws = ws;
      const beat = setInterval(() => ws.readyState === ws.OPEN && ws.send("ping"), 8000);
      ws.on("message", (d) => {
        const s = String(d);
        if (s === "pong") return;
        const m = JSON.parse(s) as ServerMsg;
        this.take(m);
        if (m.t === "WELCOME") ok();
      });
      ws.on("close", (code) => { clearInterval(beat); this.closeCode = code; for (const [seq, f] of this.acks) f({ t: "ACK", seq, ok: false, code: "CLOSED" }); this.acks.clear(); no(new Error(`closed ${code}`)); });
      ws.on("error", () => {});
    });
  }
  private take(m: ServerMsg) {
    this.log.push(m);
    switch (m.t) {
      case "WELCOME": this.seat = m.seat; this.lobby = m.lobby; this.view = m.view; this.resume = m.resume; this.seq = Math.max(this.seq, m.lastSeq); this.paused = m.paused; break;
      case "LOBBY": this.lobby = m.lobby; break;
      case "PUZZLE_PROGRESS": this.view = applyView(this.view, m); break;
      case "PLAYER_MOVED": if (this.view) this.view.pos[m.seat] = m.pos; break;
      case "ACK": this.acks.get(m.seq)?.(m); this.acks.delete(m.seq); break;
      case "FX": this.fx.push(...m.fx); break;
      case "PAUSED": this.paused = true; break;
      case "RESUMED": this.paused = false; break;
      case "CHAPTER_COMPLETED": this.result = m.result; break;
    }
  }
  send(m: ClientMsg) { if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify({ v: PROTOCOL, ...m })); }
  request(m: Unsequenced<Sequenced>, seq = ++this.seq): Promise<Ack> {
    return new Promise((ok) => {
      this.acks.set(seq, ok);
      setTimeout(() => { if (this.acks.delete(seq)) ok({ t: "ACK", seq, ok: false, code: "TIMEOUT" }); }, 5000);
      this.send({ ...m, seq } as ClientMsg);
    });
  }
  act(action: Action) {
    if (this.view?.cutscene) {
      if (action.type === "next") return this.request({ t: "STORY_ADVANCE", line: action.line as number });
      if (action.type === "choose") return this.request({ t: "STORY_CHOICE", option: action.option as string });
    }
    return this.request({ t: "PUZZLE_ACTION", action });
  }
  async walk(x: number, z: number, max = 60) {
    for (let i = 0; i < max && this.view; i++) {
      const p = this.view.pos[this.seat];
      const d = Math.hypot(x - p.x, z - p.z);
      // Always yield, or a bot already in place would spin without ever reading the server's reply.
      if (d < 0.05) return void (await sleep(40));
      const k = Math.min(1, 0.62 / d);
      const to = { x: p.x + (x - p.x) * k, z: p.z + (z - p.z) * k, ry: Math.atan2(x - p.x, z - p.z), anim: "run" };
      this.view.pos[this.seat] = { ...p, ...to };
      this.send({ t: "PLAYER_MOVED", ...to });
      await sleep(100);
    }
  }
  drop() { this.ws?.terminate(); this.ws = null; }
  leave() { this.ws?.close(1000); this.ws = null; }
  async waitFor(what: string, ok: () => unknown, ms = 10_000) {
    for (let t = 0; t < ms; t += 25) { if (ok()) return; await sleep(25); }
    throw new Error(`${this.me?.name} waited for ${what}. Last: ${this.log.slice(-6).map((m) => JSON.stringify(m).slice(0, 160)).join("\n")}`);
  }
}

export async function duo(base: string, a = "Ada", b = "Bo") {
  const [p1, p2] = await Promise.all([Player.guest(base, a), Player.guest(base, b)]);
  const { data } = await p1.api("POST", "/duos", {});
  await p2.api("POST", `/invites/${data.code}/accept`);
  await p1.join(data.duoId);
  await p2.join(data.duoId);
  return { p1, p2, duoId: data.duoId as string };
}
export async function begin(p1: Player, p2: Player, o: { chapter?: number; resume?: boolean; difficulty?: "casual" | "adventure" | "challenge" } = {}) {
  if (!o.resume) {
    p1.send({ t: "LOBBY_SELECT", chapter: o.chapter ?? 1, difficulty: o.difficulty ?? "casual" });
    await p2.waitFor("the chosen chapter", () => p2.lobby?.chapter === (o.chapter ?? 1) && p2.lobby?.difficulty === (o.difficulty ?? "casual"));
  }
  p1.send({ t: "LOBBY_READY", ready: true });
  p2.send({ t: "LOBBY_READY", ready: true });
  await p1.waitFor("both ready", () => p1.lobby?.members.every((m) => m.ready));
  p1.send({ t: "LOBBY_START", resume: !!o.resume });
  await p1.waitFor("the chapter to start", () => p1.lobby?.phase === "playing" && p1.view);
  await p2.waitFor("the chapter to start", () => p2.lobby?.phase === "playing" && p2.view);
}
/** Both bots play until `stop`, or until the chapter ends. */
export async function play(p1: Player, p2: Player, stop: () => boolean = () => false, budgetMs = 540_000) {
  const memory: Memory = {};
  const by = (role: "A" | "B") => (p1.view!.role === role ? p1 : p2);
  const refused: string[] = [];
  const end = Date.now() + budgetMs;
  const began = Date.now();
  let beat = -1;
  while (!stop() && p1.view?.status === "playing" && p2.view?.status === "playing") {
    if (Date.now() > end) throw new Error(`Out of time in ${p1.view.stage?.id ?? p1.view.cutscene?.id}; refused: ${refused.slice(-8).join(", ")}`);
    if (process.env.TRACE && beat !== p1.view.beat) { beat = p1.view.beat; process.stderr.write(`[${Math.round((Date.now() - began) / 1000)}s] ch${p1.view.chapter} ${p1.view.stage?.id ?? p1.view.cutscene?.id} refused=${refused.length}\n`); }
    if (p1.view.beat !== p2.view.beat || p1.paused || p2.paused) { await sleep(20); continue; }
    const pos = { p1: p1.view.pos.p1, p2: p2.view.pos.p2 };
    const step = decide({ ...p1.view, pos }, { ...p2.view, pos }, memory);
    if (step.kind === "wait") { await sleep(Math.min(step.ms, 500)); continue; }
    const who = by(step.role);
    if (step.kind === "move") { await who.walk(step.x, step.z, 6); continue; }
    const ack = step.kind === "travel" ? await who.request({ t: "PLAYER_INTERACTED", prop: step.prop }) : await who.act(step.action);
    if (!ack.ok) { refused.push(`${p1.view?.stage?.id}:${ack.code}`); await sleep(150); }
    // Even a very quick human sees the result of one action before starting the next.
    else await sleep(p1.view.cutscene ? 300 : 90);
  }
  return refused;
}
