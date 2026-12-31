import { DurableObject } from "cloudflare:workers";
import { CHAPTERS, QUICK_PHRASES } from "@tuntun/content";
import { connect } from "@tuntun/db";
import { MAX_SPEED, MECHANICS, Reject, createEngine, otherSeat, type Action, type ClientView, type Fx, type GameState, type Result, type Seat } from "@tuntun/engine";
import { CLOSE, PROTOCOL, STALE_MS, diffView, type ChatMsg, type ClientMsg, type Knock, type KnockState, type LobbyState, type PublicPlayer, type ServerMsg, type VoicePresence } from "@tuntun/protocol";
import { clientMsg } from "@tuntun/protocol/schema";
import { randomToken, sha256 } from "../crypto";
import type { Env } from "../env";
import type { CampaignCore } from "../repo/duos";
import { runJob, type Job } from "./persist";
import { onwards, resultOf } from "./rewards";

const engine = createEngine({ chapters: CHAPTERS, mechanics: MECHANICS });
const SEATS: Seat[] = ["p1", "p2"];
const TICKET_MS = 60_000, RESUME_MS = 15 * 60_000;
const QUIET: VoicePresence = { joined: false, muted: false, deafened: false };

interface Meta { duoId: string; members: (PublicPlayer & { seat: Seat })[]; campaign: CampaignCore }
interface Lobby { chapter: number; difficulty: GameState["difficulty"]; swap: boolean; phase: LobbyState["phase"] }
interface Game { sessionId: string; state: GameState }
/** `seen` is the last time the person asked whether they had been let in: when they stop asking, they have gone. */
interface Waiting extends Knock { seen: number; state: "waiting" | "yes" | "no" }
const KNOCK_MS = 20_000;
interface Attached { seat: Seat; userId: string; since: number }

/**
 * One instance per duo, and the only place where anything in a game is decided. Clients send intentions; the engine
 * accepts or refuses them; each player is sent a view containing only what their character can know.
 */
export class DuoRoom extends DurableObject<Env> {
  private meta: Meta | null;
  private lobby: Lobby;
  private game: Game | null;
  private lastSeq: Record<Seat, number>;
  private chat: ChatMsg[];
  /** Everything below is rebuilt after hibernation or a crash; nothing here is the only copy of progress. */
  private ready: Record<Seat, boolean> = { p1: false, p2: false };
  private leave: Record<Seat, boolean> = { p1: false, p2: false };
  private voice: Record<Seat, VoicePresence> = { p1: QUIET, p2: QUIET };
  private sent: Record<Seat, ClientView | null> = { p1: null, p2: null };
  private heard: Record<Seat, number> = { p1: 0, p2: 0 };
  private stride: Record<Seat, { ms: number; at: number }> = { p1: { ms: 0, at: 0 }, p2: { ms: 0, at: 0 } };
  private bucket: Record<Seat, { n: number; at: number }> = { p1: { n: 60, at: 0 }, p2: { n: 60, at: 0 } };
  /** Whoever pressed pause. Either player can let the story go on again. */
  private held: Seat | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private tickedAt = 0;
  private savedAt = 0;
  /** When the inviter last looked at the door without being in the room. */
  private watched = 0;
  private flushing: Promise<void> | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    const sql = ctx.storage.sql;
    sql.exec("create table if not exists kv (k text primary key, v text not null)");
    sql.exec("create table if not exists outbox (id integer primary key autoincrement, job text not null, tries integer not null default 0)");
    sql.exec("create table if not exists tickets (hash text primary key, user_id text not null, expires integer not null)");
    this.meta = this.read<Meta>("meta");
    this.lobby = this.read<Lobby>("lobby") ?? { chapter: 1, difficulty: "adventure", swap: false, phase: "lobby" };
    this.game = this.read<Game>("game");
    this.lastSeq = this.read("lastSeq") ?? { p1: 0, p2: 0 };
    this.chat = this.read<ChatMsg[]>("chat") ?? [];
    this.held = this.read<Seat>("held");
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    // Woken from hibernation, or restarted in the middle of a game: carry on where the saved state left off.
    if (this.flowing) this.run();
  }

  /* ------------------------------------------------------------ Storage */
  private read<T>(k: string): T | null {
    const row = this.ctx.storage.sql.exec<{ v: string }>("select v from kv where k = ?", k).toArray()[0];
    return row ? (JSON.parse(row.v) as T) : null;
  }
  private write(k: string, v: unknown) {
    this.ctx.storage.sql.exec("insert into kv (k, v) values (?, ?) on conflict (k) do update set v = excluded.v", k, JSON.stringify(v));
  }
  private saveGame() {
    this.savedAt = Date.now();
    this.write("game", this.game);
  }

  /* ------------------------------------------------------------ Called by the API, which has already checked who is asking */
  /** Refresh who is in this duo and what they have unlocked. Returns true when a saved game should be fetched from the database. */
  configure(meta: Meta): boolean {
    const mine = this.meta?.campaign;
    // Results may still be waiting to reach the database; never go backwards.
    const join = <T,>(a: T[] = [], b: T[] = []) => [...new Set([...a, ...b])];
    const c = meta.campaign;
    this.meta = { ...meta, campaign: mine && mine.id === c.id ? { id: c.id, unlocked: join(c.unlocked, mine.unlocked).sort((a, b) => a - b), completed: join(c.completed, mine.completed), journal: join(c.journal, mine.journal), keepsakes: join(c.keepsakes, mine.keepsakes), flags: { ...c.flags, ...mine.flags }, achievements: join(c.achievements, mine.achievements) } : c };
    this.write("meta", this.meta);
    this.tellLobby();
    return !this.game && !this.read("restored");
  }
  restore(point: { sessionId: string; state: GameState } | null) {
    this.write("restored", true);
    if (this.game || !point) return;
    this.game = { sessionId: point.sessionId, state: point.state };
    this.lobby = { ...this.lobby, phase: "lobby", chapter: point.state.chapter, difficulty: point.state.difficulty };
    this.saveGame();
    this.write("lobby", this.lobby);
  }
  async issueTicket(userId: string): Promise<string> {
    const token = randomToken();
    this.ctx.storage.sql.exec("delete from tickets where expires < ?", Date.now());
    this.ctx.storage.sql.exec("insert into tickets (hash, user_id, expires) values (?, ?, ?)", await sha256(token), userId, Date.now() + TICKET_MS);
    return token;
  }
  presence(): { online: Seat[]; live: { chapter: number; stage: string | null } | null } {
    return { online: SEATS.filter((s) => this.here(s)), live: this.game && this.lobby.phase !== "complete" ? { chapter: this.game.state.chapter, stage: this.game.state.stage?.id ?? null } : null };
  }
  /* Two digits are easy to guess and easier to mistype, so a number does not open the door. The person who sent the invitation does. */
  private get knocks() { return this.read<Waiting[]>("knocks") ?? []; }
  private atDoor(list = this.knocks): Knock[] { return list.filter((k) => k.state === "waiting" && Date.now() - k.seen < KNOCK_MS).map(({ id, who }) => ({ id, who })); }
  private saveKnocks(list: Waiting[], before: Waiting[]) {
    this.write("knocks", list);
    const now = this.atDoor(list);
    if (JSON.stringify(now) !== JSON.stringify(this.atDoor(before))) this.to("p1", { t: "KNOCKS", list: now });
  }
  private get answering() { return this.here("p1") || Date.now() - this.watched < 12_000; }
  knock(who: PublicPlayer): { id: string; state: KnockState; here: boolean } {
    const before = this.knocks, // A "no" can be a slip of the thumb. It holds for half a minute, and then they may knock again.
      old = before.find((k) => k.who.id === who.id && (k.state === "waiting" || (k.state === "no" && Date.now() - k.seen < 30_000))), k: Waiting = old ? { ...old, who, seen: old.state === "no" ? old.seen : Date.now() } : { id: randomToken(8), who, seen: Date.now(), state: "waiting" };
    this.saveKnocks([...before.filter((x) => x !== old), k].slice(-8), before);
    return { id: k.id, state: k.state, here: this.answering };
  }
  knockState(id: string, userId: string): { state: KnockState; here: boolean } {
    const before = this.knocks, k = before.find((x) => x.id === id && x.who.id === userId);
    if (!k) return { state: "gone", here: false };
    this.saveKnocks(before.map((x) => (x === k ? { ...k, seen: Date.now() } : x)), before);
    return { state: k.state, here: this.answering };
  }
  knocking(): Knock[] { this.watched = Date.now(); return this.atDoor(); }
  answered(id: string, state: "yes" | "no") { const before = this.knocks; this.saveKnocks(before.map((k) => (k.id === id ? { ...k, state } : k)), before); }
  playerChanged(p: PublicPlayer) {
    if (!this.meta) return;
    this.meta.members = this.meta.members.map((m) => (m.id === p.id ? { ...m, ...p } : m));
    this.write("meta", this.meta);
    this.tellLobby();
  }
  closeDown() {
    for (const ws of this.ctx.getWebSockets()) this.dismiss(ws, CLOSE.removed, "REMOVED", "This journey was archived.");
    this.stop();
  }

  /* ------------------------------------------------------------ Connections */
  async fetch(req: Request): Promise<Response> {
    const ticket = new URL(req.url).searchParams.get("ticket") ?? "";
    if (req.headers.get("upgrade") !== "websocket") return new Response("Expected a WebSocket", { status: 426 });
    const hash = await sha256(ticket);
    // Single use: looked up and deleted in one statement.
    const row = this.ctx.storage.sql.exec<{ user_id: string; expires: number }>("delete from tickets where hash = ? returning user_id, expires", hash).toArray()[0];
    const seat = row && row.expires > Date.now() ? this.meta?.members.find((m) => m.id === row.user_id)?.seat : undefined;
    const { 0: client, 1: server } = new WebSocketPair();
    if (!seat || !row) {
      server.accept();
      server.close(CLOSE.unauthorised, "That ticket is not valid.");
      return new Response(null, { status: 101, webSocket: client });
    }
    const before = this.socketOf(seat);
    this.ctx.acceptWebSocket(server, [seat]);
    server.serializeAttachment({ seat, userId: row.user_id, since: Date.now() } satisfies Attached);
    for (const old of this.ctx.getWebSockets(seat)) if (old !== server) this.dismiss(old, CLOSE.replaced, "REPLACED", "This journey was opened in another window.");
    this.heard[seat] = Date.now();
    this.sent[seat] = null;
    if (!before) this.ready[seat] = false;
    const resume = randomToken();
    this.ctx.storage.sql.exec("insert into tickets (hash, user_id, expires) values (?, ?, ?)", await sha256(resume), row.user_id, Date.now() + RESUME_MS);
    this.settle();
    const view = this.playing || this.lobby.phase === "complete" ? this.viewFor(seat) : null;
    this.sent[seat] = view;
    this.to(seat, { t: "WELCOME", protocol: PROTOCOL, seat, lastSeq: this.lastSeq[seat], resume, now: Date.now(), lobby: this.lobbyState(), view, paused: this.playing && !this.flowing, by: this.held, chat: this.chat });
    const known = this.read<Record<string, boolean>>("seen") ?? {};
    this.to(otherSeat(seat), { t: known[seat] && this.playing ? "PLAYER_RECONNECTED" : "PLAYER_JOINED", seat });
    if (!known[seat]) this.write("seen", { ...known, [seat]: true });
    if (seat === "p1" && this.atDoor().length) this.to("p1", { t: "KNOCKS", list: this.atDoor() });
    this.tellLobby();
    if (this.playing) {
      if (this.flowing) { this.all({ t: "RESUMED" }); this.run(); } else this.tellPaused();
    }
    await this.ensureAlarm(30_000);
    return new Response(null, { status: 101, webSocket: client });
  }
  private socketOf(seat: Seat): WebSocket | undefined {
    return this.ctx.getWebSockets(seat).find((w) => w.readyState === WebSocket.OPEN);
  }
  private here(seat: Seat) { return !!this.socketOf(seat); }
  private get bothHere() { return this.here("p1") && this.here("p2"); }
  /** Time is moving: a chapter is running, both people are here, and nobody has pressed pause. */
  private get flowing() { return this.playing && this.bothHere && !this.held; }
  private tellPaused() { this.all({ t: "PAUSED", waitingFor: SEATS.filter((s) => !this.here(s)), by: this.held }); }
  private hold(by: Seat | null) { this.held = by; this.write("held", by); }
  private get playing() { return this.lobby.phase === "playing" && !!this.game; }
  private to(seat: Seat, m: ServerMsg) {
    try { this.socketOf(seat)?.send(JSON.stringify({ v: PROTOCOL, ...m })); } catch { /* The close handler will deal with it. */ }
  }
  /** Say why before closing: a close code can take a while to surface when a proxy holds the connection open. */
  private dismiss(ws: WebSocket, close: number, code: string, message: string) {
    try { ws.send(JSON.stringify({ v: PROTOCOL, t: "ERROR", code, message } satisfies ServerMsg & { v: number })); ws.close(close, message); } catch { /* already gone */ }
  }
  private all(m: ServerMsg) { for (const s of SEATS) this.to(s, m); }

  async webSocketClose(ws: WebSocket, code: number) {
    const a = ws.deserializeAttachment() as Attached | null;
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch { /* already closed */ }
    if (a && !this.here(a.seat)) this.gone(a.seat, code === 1000 || code === 1001 ? "left" : "lost");
  }
  async webSocketError(ws: WebSocket) { await this.webSocketClose(ws, 1006); }
  private gone(seat: Seat, reason: "left" | "lost") {
    this.ready[seat] = false;
    this.leave = { p1: false, p2: false };
    this.voice[seat] = QUIET;
    this.sent[seat] = null;
    this.all({ t: "PLAYER_LEFT", seat, reason });
    if (this.playing) {
      this.stop();
      this.saveGame();
      this.tellPaused();
    }
    this.tellLobby();
    this.ctx.waitUntil(this.flush());
  }

  /* ------------------------------------------------------------ Messages */
  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    const a = ws.deserializeAttachment() as Attached | null;
    if (!a || !this.meta) return ws.close(CLOSE.unauthorised, "Unknown connection.");
    // The seat comes from the authenticated connection. Nothing in a message can speak for the other player.
    const seat = a.seat;
    const now = Date.now();
    this.heard[seat] = now;
    if (typeof data !== "string" || data.length > 4096) return this.to(seat, { t: "ERROR", code: "BAD_MESSAGE", message: "That message was not understood." });
    const b = this.bucket[seat];
    b.n = Math.min(60, b.n + ((now - b.at) / 1000) * 30);
    b.at = now;
    if (b.n < 1) return;
    b.n--;
    let raw: unknown;
    try { raw = JSON.parse(data); } catch { return this.to(seat, { t: "ERROR", code: "BAD_MESSAGE", message: "That message was not understood." }); }
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return this.to(seat, { t: "ERROR", code: "BAD_MESSAGE", message: "That message was not understood." });
    if ((raw as { v?: number }).v !== PROTOCOL) return ws.close(CLOSE.protocol, "Please refresh to get the newest version.");
    const parsed = clientMsg.safeParse(raw);
    if (!parsed.success) {
      const seq = (raw as { seq?: unknown }).seq;
      return this.to(seat, typeof seq === "number" ? { t: "ACK", seq, ok: false, code: "BAD_MESSAGE", message: "That message was not understood." } : { t: "ERROR", code: "BAD_MESSAGE", message: "That message was not understood." });
    }
    this.handle(seat, parsed.data as ClientMsg);
  }
  private handle(seat: Seat, m: ClientMsg) {
    switch (m.t) {
      case "RESYNC": this.sent[seat] = null; this.push(); this.tellLobby(); return;
      case "PLAYER_MOVED": return this.onMove(seat, m);
      case "PLAYER_INTERACTED": return this.act(seat, m.seq, (s) => engine.travel(s, seat, m.prop), () => this.to(otherSeat(seat), { t: "PLAYER_INTERACTED", seat, prop: m.prop }));
      case "PUZZLE_ACTION": return this.act(seat, m.seq, (s) => {
        // Cutscene controls have their own messages; a puzzle message can never drive the story.
        if (!s.stage) throw new Reject("NOT_NOW", "There is nothing to do here yet.");
        return engine.dispatch(s, seat, m.action as Action);
      });
      case "STORY_ADVANCE": return this.act(seat, m.seq, (s) => this.story(s, seat, { type: "next", line: m.line }));
      case "STORY_SKIP": return this.act(seat, m.seq, (s) => this.story(s, seat, { type: "skip" }));
      case "STORY_CHOICE": return this.act(seat, m.seq, (s) => this.story(s, seat, { type: "choose", option: m.option }));
      case "LOBBY_READY": this.ready[seat] = m.ready; return this.tellLobby();
      case "LOBBY_SELECT": {
        if (this.lobby.phase === "playing") return;
        if (m.chapter !== undefined && !this.meta!.campaign.unlocked.includes(m.chapter)) return this.to(seat, { t: "ERROR", code: "LOCKED", message: "That station has not answered yet." });
        this.lobby = { ...this.lobby, phase: "lobby", chapter: m.chapter ?? this.lobby.chapter, difficulty: m.difficulty ?? this.lobby.difficulty, swap: m.swap ?? this.lobby.swap };
        // Changing the plan means both people have to agree again.
        this.ready = { p1: false, p2: false };
        this.write("lobby", this.lobby);
        return this.tellLobby();
      }
      case "LOBBY_START": return this.start(seat, m.resume);
      case "LEAVE_VOTE": {
        if (!this.playing) return;
        this.leave[seat] = m.on;
        if (this.leave.p1 && this.leave.p2) return this.toLobby();
        return this.tellLobby();
      }
      case "PAUSE": {
        if (!this.playing || !!this.held === m.on) return;
        if (m.on && !this.timer) return; // Already waiting for somebody.
        this.hold(m.on ? seat : null);
        if (m.on) { this.stop(); this.saveGame(); this.tellPaused(); } else if (this.bothHere) { this.all({ t: "RESUMED" }); this.run(); } else this.tellPaused();
        return;
      }
      case "TO_LOBBY": if (this.lobby.phase === "complete") this.toLobby(); return;
      case "CHAT": {
        const msg: ChatMsg = { id: crypto.randomUUID(), seat, text: m.text, at: Date.now() };
        this.chat = [...this.chat, msg].slice(-60);
        this.write("chat", this.chat);
        return this.all({ t: "CHAT", msg });
      }
      case "QUICK": if (QUICK_PHRASES.some((p) => p.id === m.id)) this.all({ t: "QUICK", seat, id: m.id }); return;
      case "EMOTE": return this.all({ t: "EMOTE", seat, id: m.id });
      case "WORLD_PING": if (this.playing) this.all({ t: "WORLD_PING", seat, scene: this.game!.state.pos[seat].scene, x: m.x, z: m.z }); return;
      case "VOICE_PRESENCE": this.voice[seat] = m.voice; return this.tellLobby();
    }
  }
  private story(s: GameState, seat: Seat, a: Action): Result {
    if (!s.cutscene) throw new Reject("NOT_NOW");
    return engine.dispatch(s, seat, a);
  }

  /* ------------------------------------------------------------ Lobby */
  private lobbyState(): LobbyState {
    const g = this.game && this.lobby.phase !== "complete" ? this.game.state : null;
    const beat = g && g.status === "playing" ? engine.beatOf(g) : null;
    return {
      phase: this.lobby.phase, chapter: this.lobby.chapter, difficulty: this.lobby.difficulty, swap: this.lobby.swap, unlocked: this.meta?.campaign.unlocked ?? [1],
      members: (this.meta?.members ?? []).map((m) => ({ id: m.id, name: m.name, handle: m.handle, pronouns: m.pronouns, look: m.look, seat: m.seat, online: this.here(m.seat), ready: this.ready[m.seat], voice: this.voice[m.seat] })),
      saved: g ? { chapter: g.chapter, stage: g.stage?.id ?? null, title: beat?.title ?? "", difficulty: g.difficulty, playMs: g.gt } : null,
      leaveVotes: SEATS.filter((s) => this.leave[s]),
    };
  }
  private tellLobby() { if (this.meta) this.all({ t: "LOBBY", lobby: this.lobbyState() }); }
  private toLobby() {
    this.stop();
    this.hold(null);
    if (this.lobby.phase === "complete") { this.game = null; this.write("game", null); } else this.saveGame();
    this.lobby = { ...this.lobby, phase: "lobby" };
    this.write("lobby", this.lobby);
    this.ready = { p1: false, p2: false };
    this.leave = { p1: false, p2: false };
    this.sent = { p1: null, p2: null };
    this.tellLobby();
    this.ctx.waitUntil(this.flush());
  }
  private start(seat: Seat, resume: boolean) {
    const refuse = (code: string, message: string) => this.to(seat, { t: "ERROR", code, message });
    if (this.lobby.phase === "playing") return;
    if (this.meta!.members.length < 2) return refuse("NEED_PARTNER", "This journey needs two people.");
    if (!this.bothHere) return refuse("NEED_PARTNER", "Your partner is not here yet.");
    if (!this.ready.p1 || !this.ready.p2) return refuse("NOT_READY", "You both need to say you are ready.");
    const c = this.meta!.campaign;
    if (resume && this.game && this.game.state.status === "playing") {
      this.lobby = { ...this.lobby, phase: "playing", chapter: this.game.state.chapter, difficulty: this.game.state.difficulty };
    } else {
      const { chapter, difficulty, swap } = this.lobby;
      if (!c.unlocked.includes(chapter)) return refuse("LOCKED", "That station has not answered yet.");
      const seed = crypto.getRandomValues(new Int32Array(1))[0];
      let state: GameState;
      try { state = engine.create({ chapter, seed, difficulty, keepsakes: c.keepsakes, journal: c.journal, flags: c.flags, swapSeats: swap }); } catch { return refuse("LOCKED", "That chapter is not playable yet."); }
      this.game = { sessionId: crypto.randomUUID(), state };
      this.lobby = { ...this.lobby, phase: "playing" };
      this.write("eventN", 0);
      this.enqueue({ k: "session", id: this.game.sessionId, campaignId: c.id, chapter, difficulty, seed, players: this.players() });
      this.event(null, "CHAPTER_STARTED", { chapter, difficulty, swap });
    }
    this.hold(null);
    this.write("lobby", this.lobby);
    this.write("restored", true);
    this.saveGame();
    this.sent = { p1: null, p2: null };
    this.tellLobby();
    this.push();
    this.run();
    this.ctx.waitUntil(this.flush());
  }
  private players() { return this.meta!.members.map((m) => ({ userId: m.id, seat: m.seat })); }
  private userOf(seat: Seat) { return this.meta!.members.find((m) => m.seat === seat)!.id; }

  /* ------------------------------------------------------------ Playing */
  /** Game time only moves while both players are here, so nobody loses anything to a bad connection. */
  private run() {
    this.stop();
    this.tickedAt = Date.now();
    const step = () => {
      if (!this.flowing) return;
      this.advance();
      this.sweep();
      if (this.flowing) this.timer = setTimeout(step, this.period());
    };
    this.timer = setTimeout(step, this.period());
  }
  private period() { return engine.tickMs(this.game!.state) || 1000; }
  private stop() { if (this.timer) clearTimeout(this.timer); this.timer = null; }
  private advance() {
    const now = Date.now();
    const dt = Math.min(2000, now - this.tickedAt);
    if (dt <= 0) return;
    this.tickedAt = now;
    this.apply(engine.tick(this.game!.state, dt), null);
    if (now - this.savedAt > 4000 && this.game) this.saveGame();
  }
  private act(seat: Seat, seq: number, run: (s: GameState) => Result, then?: () => void) {
    if (seq <= this.lastSeq[seat]) return this.to(seat, { t: "ACK", seq, ok: true, dup: true });
    const fail = (code: string, message: string) => this.to(seat, { t: "ACK", seq, ok: false, code, message });
    if (!this.playing) return fail("NOT_PLAYING", "No chapter is running.");
    if (!this.bothHere) return fail("PAUSED", "Waiting for your partner to come back.");
    if (this.held) return fail("PAUSED", "The story is paused.");
    this.lastSeq[seat] = seq;
    this.write("lastSeq", this.lastSeq);
    // Untimed puzzles and story lines only tick once a second; bring the clock up to date before judging the action.
    if (!engine.tickMs(this.game!.state)) this.advance();
    try {
      const r = run(this.game!.state);
      this.to(seat, { t: "ACK", seq, ok: true });
      this.apply(r, seat);
      then?.();
      this.saveGame();
    } catch (e) {
      if (!(e instanceof Reject)) { console.error(JSON.stringify({ at: "act", error: String(e), stage: this.game?.state.stage?.id })); return fail("SERVER", "Something slipped. Try that again."); }
      fail(e.code, e.message === e.code ? "" : e.message);
    }
  }
  /** Take a new state from the engine and tell each player what changed for them. */
  private apply(r: Result, by: Seat | null) {
    const was = this.game!.state, s = r.state;
    this.game!.state = s;
    for (const seat of SEATS) {
      const fx: Fx[] = r.fx.filter((f) => !f.to || f.to === s.roles[seat]);
      if (fx.length) this.to(seat, { t: "FX", fx });
    }
    if (s.stage && was.stage?.id === s.stage.id) for (const role of ["A", "B"] as const) if (!was.stage.contrib[role].length && s.stage.contrib[role].length) this.all({ t: "CHECKPOINT_CONTRIBUTION", stage: s.stage.id, role });
    if (JSON.stringify(was.inv) !== JSON.stringify(s.inv)) this.all({ t: "SHARED_INVENTORY_UPDATED", inv: s.inv });
    const c = this.meta!.campaign;
    for (const k of s.keepsakes) if (!was.keepsakes.includes(k)) {
      c.keepsakes.push(k);
      this.enqueue({ k: "keepsake", campaignId: c.id, keepsake: k, chapter: s.chapter, by: this.userOf(by ?? "p1") });
      this.event(by, "KEEPSAKE_FOUND", { keepsake: k });
    }
    for (const [k, v] of Object.entries(s.flags)) if (was.flags[k] !== v) {
      c.flags[k] = v;
      this.all({ t: "STORY_CHOICE", id: k, option: v });
      this.enqueue({ k: "choice", id: this.game!.sessionId, campaignId: c.id, choice: k, option: v });
      this.event(null, "STORY_CHOICE", { choice: k, option: v });
    }
    if (r.stageCompleted && s.stage) {
      const beat = engine.beatOf(s);
      this.all({ t: "CHECKPOINT_COMPLETED", stage: r.stageCompleted, title: beat.type === "stage" ? beat.checkpoint.title : "" });
      this.enqueue({ k: "checkpoint", id: this.game!.sessionId, campaignId: c.id, stage: r.stageCompleted, players: this.players(), state: s });
      this.event(null, "CHECKPOINT_COMPLETED", { stage: r.stageCompleted, ms: Math.round(s.gt - s.stage.startedAt), mistakes: s.stage.mistakes, contributions: { A: s.stage.contrib.A.length, B: s.stage.contrib.B.length } });
      c.journal = s.journal;
      this.write("meta", this.meta);
      this.saveGame();
      this.ctx.waitUntil(this.flush());
    }
    this.push();
    if (r.beatChanged && !r.chapterCompleted) this.run();
    if (r.chapterCompleted) this.finish();
  }
  private finish() {
    this.stop();
    const s = this.game!.state, c = this.meta!.campaign;
    const result = resultOf(s, c);
    if (result.unlocked) c.unlocked = [...c.unlocked, result.unlocked];
    if (!c.completed.includes(s.chapter)) c.completed.push(s.chapter);
    c.achievements.push(...result.achievements);
    c.journal = s.journal;
    this.lobby = { ...this.lobby, phase: "complete", chapter: onwards(s.chapter, c.unlocked) };
    this.ready = { p1: false, p2: false };
    this.enqueue({ k: "complete", id: this.game!.sessionId, duoId: this.meta!.duoId, campaignId: c.id, chapter: s.chapter, unlock: result.unlocked, achievements: result.achievements, outfits: result.outfits, players: this.players(), state: s, at: Date.now() });
    this.event(null, "CHAPTER_COMPLETED", { chapter: s.chapter, ms: result.ms, mistakes: result.mistakes, contributions: result.contributions });
    this.write("meta", this.meta);
    this.write("lobby", this.lobby);
    this.write("result", result);
    this.saveGame();
    this.tellLobby();
    this.all({ t: "CHAPTER_COMPLETED", result });
    if (result.unlocked) this.all({ t: "CHAPTER_UNLOCKED", chapter: result.unlocked });
    this.ctx.waitUntil(this.flush());
  }
  private viewFor(seat: Seat) { return engine.project(this.game!.state, seat); }
  private push() {
    if (!this.game || this.lobby.phase === "lobby") return;
    for (const seat of SEATS) {
      if (!this.here(seat)) continue;
      const view = this.viewFor(seat);
      const d = diffView(this.sent[seat], view);
      if (!d) continue;
      this.sent[seat] = structuredClone(view);
      this.to(seat, { t: "PUZZLE_PROGRESS", ...d });
    }
  }
  private onMove(seat: Seat, m: { x: number; z: number; ry: number; anim: string }) {
    if (!this.flowing || !this.game!.state.stage) return;
    // Time saved up since the last steps, spent by distance: late packets are forgiven, running faster than a run is not.
    const now = Date.now(), b = this.stride[seat];
    b.ms = Math.min(700, b.ms + now - b.at);
    b.at = now;
    const from = { ...this.game!.state.pos[seat] };
    const p = engine.move(this.game!.state, seat, m, b.ms);
    b.ms = Math.max(0, b.ms - (Math.hypot(p.x - from.x, p.z - from.z) / MAX_SPEED) * 1000);
    this.to(otherSeat(seat), { t: "PLAYER_MOVED", seat, pos: p });
    if (Math.hypot(p.x - m.x, p.z - m.z) > 0.75) this.to(seat, { t: "PLAYER_MOVED", seat, pos: p, fix: true });
    else if (!engine.tickMs(this.game!.state)) this.near(seat);
  }
  /** Some views depend on where you stand (what you can read, which stall you are at). */
  private nearAt = { p1: 0, p2: 0 };
  private near(seat: Seat) {
    const now = Date.now();
    if (now - this.nearAt[seat] < 200) return;
    this.nearAt[seat] = now;
    this.push();
  }

  /* ------------------------------------------------------------ Durable side effects */
  private event(by: Seat | null, type: string, payload: Record<string, unknown>) {
    const n = (this.read<number>("eventN") ?? 0) + 1;
    this.write("eventN", n);
    this.enqueue({ k: "events", id: this.game!.sessionId, rows: [{ n, userId: by ? this.userOf(by) : null, type, payload, at: Date.now() }] });
  }
  private enqueue(job: Job) { this.ctx.storage.sql.exec("insert into outbox (job) values (?)", JSON.stringify(job)); }
  private flush(): Promise<void> {
    this.flushing ??= this.drain().finally(() => { this.flushing = null; });
    return this.flushing;
  }
  private async drain() {
    const sql = this.ctx.storage.sql;
    const db = connect(this.env.DATABASE_URL);
    for (;;) {
      const row = sql.exec<{ id: number; job: string; tries: number }>("select id, job, tries from outbox order by id limit 1").toArray()[0];
      if (!row) return;
      try {
        await runJob(db, JSON.parse(row.job) as Job);
        sql.exec("delete from outbox where id = ?", row.id);
      } catch (e) {
        console.error(JSON.stringify({ at: "persist", tries: row.tries, kind: (JSON.parse(row.job) as Job).k, error: String((e as Error).cause ?? e) }));
        sql.exec("update outbox set tries = tries + 1 where id = ?", row.id);
        await this.ensureAlarm(Math.min(300_000, 2000 * 2 ** Math.min(row.tries, 8)));
        return;
      }
    }
  }
  private async ensureAlarm(ms: number) {
    const at = await this.ctx.storage.getAlarm();
    if (!at || at > Date.now() + ms || at < Date.now()) await this.ctx.storage.setAlarm(Date.now() + ms);
  }
  /** Notice connections that died without saying goodbye. */
  private sweep() {
    for (const seat of SEATS) for (const ws of this.ctx.getWebSockets(seat)) {
      const a = ws.deserializeAttachment() as Attached;
      const last = Math.max(a.since, this.heard[seat], this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0);
      if (ws.readyState === WebSocket.OPEN && Date.now() - last > STALE_MS) { ws.close(1001, "No heartbeat."); this.gone(seat, "lost"); }
    }
  }
  private settle() { if (this.playing && this.game!.state.status === "complete") { this.lobby.phase = "complete"; this.write("lobby", this.lobby); } }
  async alarm() {
    this.sweep();
    await this.flush();
    if (this.ctx.getWebSockets().some((w) => w.readyState === WebSocket.OPEN)) await this.ensureAlarm(30_000);
  }
  /** For the completion screen after a refresh. */
  lastResult() { return this.read("result"); }
}
