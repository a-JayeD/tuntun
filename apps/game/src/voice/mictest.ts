import { AudioModule, RecordingPresets, createAudioPlayer, getRecordingPermissionsAsync, requestRecordingPermissionsAsync, setAudioModeAsync } from "expo-audio";
export interface MicTest { stop(): void; replay(): Promise<void> }
export interface TestOptions { input: string | null; echoCancellation: boolean; noiseSuppression: boolean; onLevel(l: number): void }
export async function startMicTest(o: TestOptions): Promise<MicTest> {
  const p = await requestRecordingPermissionsAsync(); if (!p.granted) throw Object.assign(new Error("denied"), { name: "NotAllowedError" });
  await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
  const opts = { ...RecordingPresets.LOW_QUALITY, isMeteringEnabled: true };
  let r = new AudioModule.AudioRecorder(opts); await r.prepareToRecordAsync(); r.record();
  const t = setInterval(() => { const db = r.getStatus().metering ?? -60; o.onLevel(Math.max(0, Math.min(1, (db + 50) / 45))); }, 80);
  return {
    stop() { clearInterval(t); void r.stop().catch(() => {}).finally(() => setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true })); },
    async replay() {
      await r.stop(); r = new AudioModule.AudioRecorder(opts); await r.prepareToRecordAsync(); r.record(); await new Promise((d) => setTimeout(d, 2600)); await r.stop();
      const player = createAudioPlayer(r.uri ?? undefined); player.play(); await new Promise((d) => setTimeout(d, 2800)); player.remove();
      r = new AudioModule.AudioRecorder(opts); await r.prepareToRecordAsync(); r.record();
    },
  };
}
export async function listDevices() { return { inputs: [] as { id: string; label: string }[], outputs: [] as { id: string; label: string }[] }; }
export async function micPermission(): Promise<"unknown" | "granted" | "denied"> { const p = await getRecordingPermissionsAsync(); return p.granted ? "granted" : p.canAskAgain ? "unknown" : "denied"; }
