export interface MicTest { stop(): void; /** Plays back the last few seconds. */ replay(): Promise<void> }
export interface TestOptions { input: string | null; echoCancellation: boolean; noiseSuppression: boolean; onLevel(l: number): void }
export async function startMicTest(o: TestOptions): Promise<MicTest> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: o.echoCancellation, noiseSuppression: o.noiseSuppression, autoGainControl: true, ...(o.input ? { deviceId: { ideal: o.input } } : {}) } });
  const ctx = new AudioContext(), a = ctx.createAnalyser(); a.fftSize = 512; ctx.createMediaStreamSource(stream).connect(a);
  const buf = new Float32Array(a.fftSize), t = setInterval(() => { a.getFloatTimeDomainData(buf); let s = 0; for (const x of buf) s += x * x; o.onLevel(Math.min(1, Math.sqrt(s / buf.length) * 5.5)); }, 60);
  const cut = () => { clearInterval(t); stream.getTracks().forEach((x) => x.stop()); void ctx.close(); };
  return {
    stop: cut,
    replay: () => new Promise((done, no) => {
      // The recording stays in this tab's memory and is thrown away after it plays.
      const r = new MediaRecorder(stream), parts: Blob[] = [];
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = () => { const url = URL.createObjectURL(new Blob(parts, { type: r.mimeType })), el = new Audio(url); el.onended = () => { URL.revokeObjectURL(url); done(); }; el.onerror = () => no(new Error("play")); void el.play().catch(no); };
      r.start(); setTimeout(() => r.stop(), 2600);
    }),
  };
}
export async function listDevices() { const all = await navigator.mediaDevices?.enumerateDevices().catch(() => []) ?? []; const pick = (k: string) => all.filter((d) => d.kind === k && d.deviceId).map((d, i) => ({ id: d.deviceId, label: d.label || `Device ${i + 1}` })); return { inputs: pick("audioinput"), outputs: pick("audiooutput") }; }
export async function micPermission(): Promise<"unknown" | "granted" | "denied"> { try { const p = await navigator.permissions.query({ name: "microphone" as PermissionName }); return p.state === "prompt" ? "unknown" : p.state; } catch { return "unknown"; } }
