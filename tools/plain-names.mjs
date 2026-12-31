/**
 * Gives every file of a web build a name made of letters, digits, dots, dashes and underscores, and updates whatever
 * mentions it. Expo writes names such as "@expo-google-fonts/…" and "[code]-….js"; Cloudflare answers those with a
 * redirect to an encoded spelling, and browsers have been seen to follow that redirect round and round for ever.
 *   node tools/plain-names.mjs apps/game/dist
 */
import { existsSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dist = process.argv[2], odd = /[^A-Za-z0-9._-]+/g, plain = (name) => name.replace(odd, (m, at) => (at ? "_" : ""));
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? [...walk(join(dir, e.name)), join(dir, e.name)] : [join(dir, e.name)]));
const slash = (p) => p.replaceAll("\\", "/");

// Deepest first, so that a folder is renamed after what is inside it.
const renamed = new Map();
for (const path of walk(dist)) {
  const at = slash(path).lastIndexOf("/"), name = slash(path).slice(at + 1), to = plain(name);
  // "icon@2x.png" stays: the app puts that name together from its parts, so there is no mention of it to update.
  if (to === name || /@\dx\.\w+$/.test(name)) continue;
  const target = join(path.slice(0, at), to);
  if (existsSync(target)) throw new Error(`Two files would both be called ${target}`);
  renameSync(path, target);
  renamed.set(name, to);
}
const files = walk(dist).filter((f) => /\.(js|html|json|css)$/.test(f));
let mentions = 0;
for (const file of files) {
  const before = readFileSync(file, "utf8");
  let text = before;
  for (const [name, to] of renamed) for (const form of new Set([name, encodeURIComponent(name), encodeURI(name)])) { const parts = text.split(form); mentions += parts.length - 1; text = parts.join(to); }
  if (text !== before) writeFileSync(file, text);
}
console.log(`Plain names: ${renamed.size} renamed, ${mentions} mentions updated.`);
