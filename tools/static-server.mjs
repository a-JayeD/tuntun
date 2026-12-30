// Tiny SPA static server for checking exported web builds: node tools/static-server.mjs <dir> <port>
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, normalize } from "node:path";
const [dir = "apps/game/dist", port = "4173"] = process.argv.slice(2);
const types = { ".html": "text/html", ".js": "text/javascript", ".wasm": "application/wasm", ".json": "application/json", ".png": "image/png", ".ttf": "font/ttf", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".css": "text/css" };
createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "");
  let file = join(dir, path);
  try { if (!(await stat(file)).isFile()) throw 0; } catch { file = join(dir, "index.html"); }
  res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" });
  res.end(await readFile(file));
}).listen(Number(port), () => console.log(`http://localhost:${port}`));
