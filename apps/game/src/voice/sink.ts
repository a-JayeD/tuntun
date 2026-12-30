/** Phones play remote voices by themselves; here we only set how loud they are. */
export interface Sink { track(t: MediaStreamTrack | null): void; mine(t: MediaStreamTrack | null): void; volume(v: number): void; output(id: string | null): Promise<void>; levels(): { me: number; partner: number } | null; resume(): Promise<boolean>; free(): void }
export function createSink(): Sink {
  let remote: any = null, vol = 1;
  const apply = () => { if (remote) { remote.enabled = vol > 0; remote._setVolume?.(vol * 4); } };
  return { track(t) { remote = t; apply(); }, mine() {}, volume(v) { vol = v; apply(); }, async output() {}, levels: () => null, async resume() { return true; }, free() { remote = null; } };
}
export const canPickOutput = false;
