import { installed } from "./fullscreen";
export type Device = "android" | "iphone" | "other";
const ua = navigator.userAgent;
// An iPad calls itself a Mac, but no Mac has a touch screen.
export const device: Device = /Android/i.test(ua) ? "android" : /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? "iphone" : "other";
export const isApp = installed;
/** Some browsers offer to put the game on the home screen, and let us choose the moment. */
let offer: (Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }) | null = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); offer = e as typeof offer; });
export const canAsk = () => !!offer;
export async function askToInstall(): Promise<boolean> { if (!offer) return false; const o = offer; offer = null; await o.prompt(); return (await o.userChoice).outcome === "accepted"; }
