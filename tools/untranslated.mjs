/**
 * Lists every piece of text in the interface, the puzzles and the chapters that has no Bangla version yet.
 *   pnpm bangla [--check] [--all]
 */
import { readFileSync, readdirSync } from "node:fs";
import ts from "typescript";
import { BANGLA, CHAPTERS, bangla } from "@tuntun/content";
import { banglaShapes } from "../packages/content/src/bangla/ui.ts";
const SKIP = new Set(["testID", "face", "icon", "kind", "tone", "style", "id", "pointerEvents", "accessibilityRole", "accessibilityLiveRegion", "importantForAccessibility", "keyboardShouldPersistTaps", "autoCapitalize", "strokeLinecap", "strokeLinejoin", "d", "fill", "stroke", "viewBox", "transform", "textAnchor", "key", "size", "which", "skin", "animationType", "name", "href", "autoComplete", "resizeMode", "after"]);
const files = (d) => readdirSync(d, { recursive: true, withFileTypes: true }).filter((f) => /\.tsx?$/.test(f.name)).map((f) => `${f.parentPath}/${f.name}`);
const out = new Map(), add = (s, f) => { const t = s.replace(/\s+/g, " ").trim(); if (/[a-z]{2}/.test(t) && !out.has(t)) out.set(t, f.replace(/.*\/src\//, "")); };
function scan() {
  for (const f of [...files("apps/game/src/app"), ...files("apps/game/src/game"), ...files("apps/game/src/ui"), ...files("apps/game/src/voice"), ...files("apps/game/src/state")]) {
    const src = ts.createSourceFile(f, readFileSync(f, "utf8"), ts.ScriptTarget.Latest, true, f.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const go = (n) => {
      if (ts.isImportDeclaration(n) || ts.isTypeNode(n) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) return;
      if (ts.isJsxAttribute(n) && SKIP.has(n.name.getText())) return;
      if (ts.isPropertyAssignment(n) && SKIP.has(n.name.getText().replace(/"/g, ""))) return;
      if (ts.isCallExpression(n) && /(^|\.)(Error|querySelector|play|ui|get|set|test|includes|join|push|replace|post|request|error|log|warn|emit|on|act)$/.test(n.expression.getText()) && !/\btoast$/.test(n.expression.getText())) { n.arguments.forEach((a) => { if (!ts.isStringLiteral(a)) go(a); }); return; }
      if (ts.isJsxText(n)) add(n.text, f);
      else if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && ts.isCallExpression(n.parent) && /^(words|labels|spoken)$/.test(n.parent.expression.getText())) add(n.text, f); // asked for in so many words
      else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) { if (ts.isBinaryExpression(n.parent) && /[=!]==?/.test(n.parent.operatorToken.getText())) return; if (/^[A-Z“…].*[a-z]|[a-z,]+ [a-z]+ ?[a-z]*/.test(n.text) && !/^[A-Z][a-zA-Z]+$/.test(n.text) || (/^[A-Z][a-z]+$/.test(n.text) && !/^(Escape|Space|Enter|Bearer)$/.test(n.text))) if (!/^[\w-]+\/|#[0-9a-f]{3}|rgba|^M[\d ]|px|deg|\d ?ms/.test(n.text)) add(n.text, f); }
      else if (ts.isTemplateExpression(n)) { let i = 0; const s = n.head.text + n.templateSpans.map((x) => `{${"abcdef"[i++]}}${x.literal.text}`).join(""); if (/[a-z]{2} |[A-Z][a-z]+|[a-z]{3}/.test(s.replace(/\{\w\}/g, "")) && !/[<>;=]|rgba|scale|rotate|\/|^\{a\}-|translate|deg/.test(s)) add(s, f); n.templateSpans.forEach((x) => go(x.expression)); return; }
      ts.forEachChild(n, go);
    };
    go(src);
  }
  // What the puzzles themselves say: messages, bubbles and refusals.
  for (const f of [...files("packages/engine/src"), "apps/server/src/room/duo-room.ts"]) { const src = ts.createSourceFile(f, readFileSync(f, "utf8"), ts.ScriptTarget.Latest, true), go = (n) => { if (ts.isImportDeclaration(n)) return; if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && /[a-z]{2} |[a-z][.!?…]["”)]?$/.test(n.text) && !/^\w+$/.test(n.text)) add(n.text, f.replace(/.*packages\//, "/src/")); else if (ts.isTemplateExpression(n)) { let i = 0; const s = n.head.text + n.templateSpans.map((x) => `{${"abcdef"[i++]}}${x.literal.text}`).join(""); if (/[a-z]{2} /.test(s)) add(s, f.replace(/.*packages\//, "/src/")); n.templateSpans.forEach((x) => go(x.expression)); } else ts.forEachChild(n, go); }; go(src); }
  // What the server says when it has to refuse something.
  for (const f of files("apps/server/src")) for (const m of readFileSync(f, "utf8").matchAll(/new Fail\(\d+, "[A-Z_]+", "([^"]*)"/g)) add(m[1], f);
  for (const m of readFileSync("packages/protocol/src/schema.ts", "utf8").matchAll(/, "([A-Z][^"]+[.])"\)/g)) add(m[1], "schema.ts");
  return out;
}
const told = () => { for (const c of CHAPTERS) for (const b of c.beats) { add(b.title ?? "", `${c.number}`); if (b.type !== "stage") continue; for (const r of ["A", "B"]) { add(b.objective[r], `${c.number}`); b.hints[r].forEach((h) => add(h, `${c.number}`)); b.props[r].forEach((p) => add(p.label, `${c.number}/label`)); } Object.values(b.checkpoint).forEach((x) => add(x, `${c.number}/done`)); b.keepsake?.spots.forEach((s) => { add(s.label, `${c.number}/spot`); add(s.junk ?? "", `${c.number}/spot`); }); add(b.keepsake?.clue ?? "", `${c.number}/clue`); } };
/** Not for players: fonts, database commands, errors for programmers. */
const INSIDE = /_\d00[A-Z]|^(create table|select|insert into|delete from|update) |^M\{a\}|^(No mechanic|Unknown scene|Unknown action|No heartbeat|Expected a)|not allowed$|out of range$/;
scan(); told();
const shape = (t) => t.replaceAll("#}", "}"), shapes = new Set(Object.keys(banglaShapes).map(shape)), left = [...out].filter(([t]) => bangla(t) === t && !shapes.has(t) && !/moment\{c\} in the right place/.test(t) && !INSIDE.test(t));
for (const [t, f] of process.argv.includes("--all") ? out : left) console.log(`${f}\t${t}`);
console.error(`${left.length} of ${out.size} without Bangla (${Object.keys(BANGLA).length} known).`);
if (left.length && process.argv.includes("--check")) process.exit(1);
