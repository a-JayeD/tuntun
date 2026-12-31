/** Draws the app icons (for phones and for the web version), splash mark and favicon from one original drawing. Run: node tools/icons.mjs */
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const out = (f) => fileURLToPath(new URL(`../apps/game/assets/brand/${f}`, import.meta.url));
const bird = (mono) => { const f = (c) => (mono ? "#fff" : c), hole = mono ? "#000" : null; return `
  <g transform="translate(512 548)">
    <path d="M-20-300c-34-62-4-104 40-112 8 40 34 66 62 96-34 2-70 6-102 16Z" fill="${f("#b9762f")}"/>
    <path d="M44-306c0-44 26-66 58-66 2 28 0 50-12 74Z" fill="${f("#d98b3a")}"/>
    <path d="M0-300c180 0 292 126 292 296S180 292 0 292-292 166-292-4-180-300 0-300Z" fill="${f("url(#body)")}"/>
    ${mono ? "" : `<path d="M-250 96c70 56 160 82 250 82s180-26 250-82" fill="none" stroke="#a9702a" stroke-width="10"/><path d="M-262 60c78 58 168 86 262 86s184-28 262-86" fill="none" stroke="#f6d58a" stroke-width="5" opacity=".7"/>
    ${[-200, -120, 120, 200].map((x) => `<circle cx="${x}" cy="${168 - Math.abs(x) * 0.3}" r="12" fill="#fbe3a6"/>`).join("")}
    <path d="M-210-186c52-60 128-88 210-88" fill="none" stroke="#fff0c4" stroke-width="20" stroke-linecap="round" opacity=".55"/>`}
    <circle cx="-108" cy="-44" r="118" fill="${f("#7a4a1f")}"/><circle cx="-108" cy="-44" r="92" fill="${mono ? hole : "#fff3cf"}"/><circle cx="-84" cy="-38" r="48" fill="${f("#16202e")}"/><circle cx="-66" cy="-58" r="15" fill="${mono ? hole : "#fff"}"/>
    <circle cx="136" cy="-44" r="100" fill="${f("#7a4a1f")}"/><circle cx="136" cy="-44" r="76" fill="${mono ? hole : "#c9f0ea"}"/><circle cx="120" cy="-38" r="40" fill="${f("#16202e")}"/><circle cx="134" cy="-54" r="12" fill="${mono ? hole : "#fff"}"/>
    <path d="M-34 44h96l-46 88Z" fill="${f("#c4562f")}"/>${mono ? "" : `<path d="M-34 44h96l-22 22h-52Z" fill="#e37a45"/>`}
  </g>`; };
const defs = `<defs><radialGradient id="body" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#ffd980"/><stop offset=".55" stop-color="#dba443"/><stop offset="1" stop-color="#a96a24"/></radialGradient><linearGradient id="sea" x2="0" y2="1"><stop offset="0" stop-color="#1c4257"/><stop offset=".6" stop-color="#0f2839"/><stop offset="1" stop-color="#081722"/></linearGradient><radialGradient id="glow"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".55"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient></defs>`;
// The thread runs behind the bird from edge to edge, so two icons side by side would join up.
const back = `<rect width="1024" height="1024" fill="url(#sea)"/><circle cx="512" cy="540" r="520" fill="url(#glow)"/><path d="M-20 700C150 560 220 860 420 760S760 560 1044 700" fill="none" stroke="#f0c668" stroke-width="22" stroke-linecap="round"/>`;
const svg = (inner, size = 1024) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">${defs}${inner}</svg>`;
const shrink = (k, x) => `<g transform="translate(512 512) scale(${k}) translate(-512 -512)">${x}</g>`;
const jobs = {
  "icon.png": [1024, svg(back + bird())], "adaptive-foreground.png": [1024, svg(shrink(0.62, bird())), true], "adaptive-background.png": [1024, svg(back)], "monochrome.png": [1024, svg(`<mask id="m"><rect width="1024" height="1024" fill="#000"/>${shrink(0.62, bird(true))}</mask><rect width="1024" height="1024" fill="#fff" mask="url(#m)"/>`), true],
  "../../public/icon-192.png": [192, svg(back + bird(), 192)], "../../public/icon-512.png": [512, svg(back + bird(), 512)], "../../public/icon-maskable.png": [512, svg(back + shrink(0.74, bird()), 512)],
  "splash.png": [512, svg(bird(), 512), true], "favicon.png": [64, svg(shrink(1.35, bird()), 64), true], "share.png": [512, svg(back + bird(), 512)],
};
const b = await chromium.launch(), p = await b.newPage();
for (const [name, [size, s, clear]] of Object.entries(jobs)) { await p.setViewportSize({ width: size, height: size }); await p.setContent(`<style>*{margin:0}svg{display:block}</style>${s}`); writeFileSync(out(name), await p.screenshot({ omitBackground: !!clear })); }
await b.close(); console.log(Object.keys(jobs).join(" "));
