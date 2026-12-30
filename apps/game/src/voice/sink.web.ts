/** Plays the partner and measures both voices. Browser version. */
export interface Sink { track(t: MediaStreamTrack | null): void; mine(t: MediaStreamTrack | null): void; volume(v: number): void; output(id: string | null): Promise<void>; levels(): { me: number; partner: number } | null; resume(): Promise<boolean>; free(): void }

export function createSink(): Sink {
  const el = document.createElement("audio"); el.autoplay = true; (el as any).playsInline = true;
  const ctx = new AudioContext();
  const meter = () => { const a = ctx.createAnalyser(); a.fftSize = 512; a.smoothingTimeConstant = 0.35; return { a, buf: new Float32Array(a.fftSize), src: null as MediaStreamAudioSourceNode | null }; };
  const me = meter(), them = meter();
  // Phones by Apple ignore the volume of an <audio> element, so there the voice goes through a gain node instead.
  el.volume = 0.5; const viaGain = el.volume !== 0.5; el.volume = 1;
  const gain = ctx.createGain(); if (viaGain) { them.a.connect(gain); gain.connect(ctx.destination); }
  let vol = 1;
  const plug = (m: typeof me, t: MediaStreamTrack | null) => { m.src?.disconnect(); m.src = t ? ctx.createMediaStreamSource(new MediaStream([t])) : null; m.src?.connect(m.a); };
  const rms = (m: typeof me) => { if (!m.src) return 0; m.a.getFloatTimeDomainData(m.buf); let s = 0; for (const x of m.buf) s += x * x; return Math.min(1, Math.sqrt(s / m.buf.length) * 5.5); };
  const apply = () => { if (viaGain) { gain.gain.value = vol; el.muted = true; } else { el.volume = Math.min(1, vol); el.muted = vol === 0; } };
  return {
    track(t) { plug(them, t); el.srcObject = t ? new MediaStream([t]) : null; apply(); if (t) void this.resume(); },
    mine(t) { plug(me, t); },
    volume(v) { vol = v; apply(); },
    async output(id) { if (id && "setSinkId" in el) await (el as any).setSinkId(id).catch(() => {}); },
    levels: () => ({ me: rms(me), partner: rms(them) }),
    async resume() { try { await ctx.resume(); if (el.srcObject) await el.play(); return true; } catch { return false; } },
    free() { me.src?.disconnect(); them.src?.disconnect(); el.srcObject = null; void ctx.close(); },
  };
}
export const canPickOutput = typeof HTMLMediaElement !== "undefined" && "setSinkId" in HTMLMediaElement.prototype;
