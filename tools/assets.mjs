#!/usr/bin/env node
/**
 * Writes apps/game/assets/manifest.json: every picture, sound, typeface and 3D model file in the game, where it came
 * from and under what licence. `--check` fails if a file was added, changed or removed without running this again.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url)), out = join(root, "apps/game/assets/manifest.json"), need = createRequire(join(root, "apps/game/package.json"));
const walk = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)])) : []).sort();
const OWN = "Original to Tuntun. All rights reserved by the project owner.", assets = [];
const add = (id, kind, file, path, source, licence) => { const b = readFileSync(file); assets.push({ id, kind, path, source, licence, bytes: b.length, sha256: createHash("sha256").update(b).digest("hex") }); };

for (const f of walk(join(root, "apps/game/assets/audio"))) {
  const m = /audio\/(music|ambience|sfx)\/(.+)\.(mp3|m4a|wav|ogg)$/.exec(f);
  if (m) add(`${m[1]}/${m[2]}`, m[1], f, relative(root, f), "Synthesised by tools/audio, written for this game. No samples.", OWN);
}
for (const f of walk(join(root, "apps/game/assets/brand"))) add(`brand/${f.split("/").pop().replace(/\.\w+$/, "")}`, f.includes("share") || f.includes("splash") ? "image" : "icon", f, relative(root, f), "Drawn by tools/icons.mjs, written for this game.", OWN);
for (const [name, dir] of [["ui icons", "apps/game/src/ui/icons.tsx"], ["portraits", "apps/game/src/ui/portrait.tsx"], ["signs", "apps/game/src/ui/signs.tsx"]]) add(`vector/${name.replace(" ", "-")}`, "icon", join(root, dir), dir, "Vector drawings written as code for this game.", OWN);
for (const f of walk(join(root, "apps/game/src/world")).filter((p) => /world\/(actors|props|scenes)\/|world\/(paintings|atlas|materials)\.ts/.test(p))) add(`model/${relative(join(root, "apps/game/src/world"), f).replace(/\.tsx?$/, "")}`, "model", f, relative(root, f), "Geometry, materials, textures and movement written as code for this game.", OWN);

const fonts = ["app/_layout.tsx", "ui/bangla-font.ts"].map((f) => readFileSync(join(root, "apps/game/src", f), "utf8")).join("\n");
for (const f of walk(join(root, "apps/game/assets/fonts"))) add(`font/web/${f.split("/").pop().replace(/\.\w+$/, "")}`, "font", f, relative(root, f), "The Bangla letters of Hind Siliguri, cut out by tools/bangla-font.sh. Copyright (c) 2015 Indian Type Foundry", "SIL Open Font License 1.1");
for (const [, pkg, cut] of fonts.matchAll(/from "@expo-google-fonts\/([\w-]+)\/(\w+)"/g)) {
  const dir = join(need.resolve(`@expo-google-fonts/${pkg}/package.json`), ".."), file = walk(join(dir, cut)).find((p) => p.endsWith(".ttf"));
  const owner = readFileSync(join(dir, "LICENSE_FONT"), "utf8").split("\n")[0].trim().replace(/\s*\([^)]*@[^)]*\)/, "");
  add(`font/${pkg}/${cut}`, "font", file, `node_modules/@expo-google-fonts/${pkg}/${cut}/${file.split("/").pop()}`, `Google Fonts. ${owner}`, "SIL Open Font License 1.1");
}
const text = `${JSON.stringify({ note: "Written by tools/assets.mjs. Do not edit by hand.", assets }, null, 1)}\n`;
if (process.argv.includes("--check")) {
  const ok = existsSync(out) && readFileSync(out, "utf8") === text;
  console.log(ok ? `${assets.length} assets, all accounted for.` : "assets/manifest.json is out of date. Run: pnpm assets"); process.exit(ok ? 0 : 1);
}
writeFileSync(out, text);
console.log(`${assets.length} assets: ${Object.entries(Object.groupBy(assets, (a) => a.kind)).map(([k, v]) => `${v.length} ${k}`).join(", ")}, ${(assets.reduce((n, a) => n + a.bytes, 0) / 1e6).toFixed(1)} MB`);
