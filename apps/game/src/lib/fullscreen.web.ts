type Turn = ScreenOrientation & { lock?(o: string): Promise<void> };
/** Opened from the home screen rather than in a browser tab. */
export const installed = () => window.matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
/** Android browsers can fill the screen and turn the game sideways by themselves. iPhones cannot. */
export const canFill = () => !installed() && !!document.documentElement.requestFullscreen && !!(screen.orientation as Turn | undefined)?.lock;
export const isFilled = () => !!document.fullscreenElement;
/** Has to be called from a tap. Says whether the game now lies sideways. */
export async function fill(): Promise<boolean> {
  if (!canFill()) return false;
  try { if (!isFilled()) await document.documentElement.requestFullscreen({ navigationUI: "hide" }); await (screen.orientation as Turn).lock!("landscape"); return true; } catch { return false; }
}
export const unfill = async () => { if (isFilled()) await document.exitFullscreen().catch(() => {}); };
