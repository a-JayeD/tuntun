/**
 * A stand-in for the RealtimeKit client, for machines that cannot reach Cloudflare's media servers.
 * It joins the two test pages by a direct WebRTC call, so real sound from a (made-up) microphone crosses between them
 * and everything of ours is exercised: microphone, mute, push to talk, deafen, meters and coming back after a drop.
 * It says nothing about RealtimeKit itself. Only test builds look for it.
 */
export function standIn() {
  const g = globalThis as any;
  const emitter = () => { const on: Record<string, ((x: any) => void)[]> = {}; return { on(e: string, f: (x: any) => void) { (on[e] ??= []).push(f); }, emit(e: string, x: any) { for (const f of on[e] ?? []) f(x); } }; };
  g.__voiceStandIn = async (o: any) => {
    const id = crypto.randomUUID(), self: any = emitter(), joined: any = emitter(), participants: any = emitter(), meta: any = emitter();
    let pc: RTCPeerConnection | null = null, peer: any = null, open = false;
    const say = (m: object) => g.__signal(JSON.stringify({ from: id, ...m }));
    const denied = () => g.__denyMic === true;
    Object.assign(self, {
      id, audioEnabled: false, audioTrack: null, mediaPermissions: { audio: "NOT_REQUESTED" },
      async enableAudio() {
        if (denied()) { self.mediaPermissions.audio = "DENIED"; self.emit("mediaPermissionUpdate", { message: "DENIED", kind: "audio" }); throw new Error("denied"); }
        self.audioTrack = (await navigator.mediaDevices.getUserMedia({ audio: o.defaults?.mediaConfiguration?.audio ?? true })).getAudioTracks()[0];
        self.audioEnabled = true; self.mediaPermissions.audio = "ACCEPTED"; await pc?.getSenders()[0]?.replaceTrack(self.audioTrack);
        self.emit("audioUpdate", { audioEnabled: true, audioTrack: self.audioTrack }); say({ t: "audio", on: true });
      },
      async disableAudio() { self.audioTrack?.stop(); self.audioTrack = null; self.audioEnabled = false; await pc?.getSenders()[0]?.replaceTrack(null); self.emit("audioUpdate", { audioEnabled: false }); say({ t: "audio", on: false }); },
      getAudioDevices: async () => (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "audioinput"),
      getSpeakerDevices: async () => (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "audiooutput"),
      getCurrentDevices: () => ({}), setDevice: async () => {},
    });
    joined.toArray = () => (peer ? [peer] : []); participants.joined = joined;
    const connect = (from: string, calling: boolean) => {
      pc?.close(); pc = new RTCPeerConnection(); peer = { id: from, audioEnabled: false, audioTrack: null };
      pc.ontrack = (e) => { peer.audioTrack = e.track; joined.emit("audioUpdate", peer); };
      // Only the caller makes the line; the other side answers on the one it is given.
      if (calling) void pc.addTransceiver("audio", { direction: "sendrecv" }).sender.replaceTrack(self.audioTrack);
      return pc;
    };
    const gathered = (p: RTCPeerConnection) => new Promise<void>((done) => { if (p.iceGatheringState === "complete") done(); else p.addEventListener("icegatheringstatechange", () => { if (p.iceGatheringState === "complete") done(); }); });
    const heard = () => { say({ t: "audio", on: self.audioEnabled }); joined.emit("participantJoined", peer); };
    const receive = async (m: any) => {
      if (!open || m.from === id) return;
      if (m.t === "hello") { if (m.first) say({ t: "hello" }); if (id < m.from && peer?.id !== m.from) { const p = connect(m.from, true); await p.setLocalDescription(await p.createOffer()); await gathered(p); say({ t: "offer", sdp: p.localDescription!.sdp }); } }
      else if (m.t === "offer") { const p = connect(m.from, false); await p.setRemoteDescription({ type: "offer", sdp: m.sdp }); p.getTransceivers()[0].direction = "sendrecv"; await p.getSenders()[0].replaceTrack(self.audioTrack); await p.setLocalDescription(await p.createAnswer()); await gathered(p); say({ t: "answer", sdp: p.localDescription!.sdp }); heard(); }
      else if (m.t === "answer") { await pc!.setRemoteDescription({ type: "answer", sdp: m.sdp }); heard(); }
      else if (m.t === "audio" && peer?.id === m.from) { peer.audioEnabled = m.on; joined.emit("audioUpdate", peer); }
      else if (m.t === "bye" && peer?.id === m.from) { peer = null; pc?.close(); pc = null; joined.emit("participantLeft", {}); }
    };
    let line = Promise.resolve(); g.__receive = (m: string) => { line = line.then(() => receive(JSON.parse(m))).catch((e) => console.error("stand-in", String(e))); };
    const shut = () => { if (!open) return; open = false; say({ t: "bye" }); pc?.close(); pc = null; peer = null; self.audioTrack?.stop(); };
    g.__dropCall = () => { shut(); self.emit("roomLeft", { state: "disconnected" }); };
    addEventListener("pagehide", shut);
    return { self, participants, meta, async join() { open = true; if (o.defaults?.audio) await self.enableAudio().catch(() => {}); self.emit("roomJoined", { reconnected: false }); say({ t: "hello", first: true }); }, async leave() { shut(); } };
  };
}
