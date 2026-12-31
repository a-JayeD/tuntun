import { PARTS } from "@tuntun/engine";
import { memo } from "react";
import Svg, { Circle, Defs, Ellipse, G, Line as SLine, LinearGradient, Path, Rect, Stop } from "react-native-svg";

/* Pictures for the puzzles of chapters 6 to 18. Line drawings live on a 48 by 48 square. */
const ART: Record<string, string> = {
  lighthouse: "M19 42l3-26h4l3 26ZM17 42h14M20 16h8v-5h-8ZM28 12l12-4M28 15l12 3M20 30h8", island: "M6 38q18-10 36 0M24 34q-2-12 4-20M28 14q-10-4-14 4M28 14q8-6 14 2M28 14q2 6 8 10M28 14q-8 0-10 8", lantern: "M9 22h30v8q0 12-15 12T9 30ZM6 22h36M18 16q-4-4 0-8M26 16q-4-4 0-8M34 16q-4-4 0-8", hour: "M24 7a17 17 0 1 0 .1 0M24 14v10l7 5",
  rooms: "M16 32a8 8 0 1 1 6-13l18 0v6h-5v5h-5v-5h-8a8 8 0 0 1-6 7ZM14 24v.1", orbit: "M20 20l8 8M12 28l8-8 8 8-8 8ZM28 12l8 8M30 10l8 8-4 4-8-8ZM10 40q-2-6 2-10M6 42q-4-10 4-18", giants: "M8 42V22l16-14 16 14v20ZM20 42V30h8v12M14 26h4M30 26h4", express: "M10 34V14h22v20ZM32 22h8v12h-8M14 19h6v6h-6ZM24 19h5v6h-5ZM16 40a3 3 0 1 0 .1 0M32 40a3 3 0 1 0 .1 0M36 22v-8h4",
  blue: "M6 26q14-16 28 0-14 14-28 0ZM34 26l9-9v18ZM14 24v.1M20 40q4-4 8 0t8 0", alchemist: "M19 7h10M21 7v12L10 38q-1 4 3 4h22q4 0 3-4L27 19V7M15 32h18M22 26v.1M27 36v.1", relocation: "M10 32V18l14-10 14 10v14ZM6 32h36M14 38a3 3 0 1 0 .1 0M34 38a3 3 0 1 0 .1 0M21 32V23h6v9", road: "M5 33v-7l8-2 5-8h13l6 8 6 2v7ZM14 37a4 4 0 1 0 .1 0M34 37a4 4 0 1 0 .1 0M20 17v7h15M24 24v-8",
  dawn: "M8 30q0-14 16-14t16 14q0 8-6 8H14q-6 0-6-8ZM18 18l-3 8M26 17l-3 9M34 20l-3 7M24 11V6M12 14 9 10M36 14l3-4", labyrinth: "M24 43V28M24 28q-14 2-14-10 0-8 8-8 2-6 8-5 6-1 7 6 7 1 6 9-1 9-15 8ZM24 34l-7-5M24 32l6-5", sanctuary: "M24 24q10 0 11 9 0 7-6 6-5-2-10 0-6 1-6-6 1-9 11-9ZM12 20a3 4 0 1 0 .1 0M20 11a3 4 0 1 0 .1 0M28 11a3 4 0 1 0 .1 0M36 20a3 4 0 1 0 .1 0", "storm-home": "M8 42V16h6v5h5v-5h10v5h5v-5h6v26ZM20 42v-9q4-5 8 0v9M24 10V5l7 2-7 3",
  wild: "M7 15h9l3-5h10l3 5h9v24H7ZM24 20a7 7 0 1 0 .1 0M36 20v.1", "last-city": "M20 42V12l4-8 4 8v30ZM8 42V26h8v16M32 42V22h8v20M24 16v.1M24 24v.1M24 32v.1",
  stag: "M22 42V28q-8-2-8-9l10 3 10-3q0 7-8 9v14M20 20q-8-4-8-14M16 13l-6-2M28 20q8-4 8-14M32 13l6-2", heron: "M20 44l2-14M27 44l-1-14M14 28q10-10 20 0-8 6-20 0ZM30 24q6-6 0-12-2-6 4-5l10 3-10 2", lynx: "M12 20 10 7l9 7h10l9-7-2 13q3 14-12 18-15-4-12-18ZM18 24v.1M30 24v.1M21 31l3 2 3-2", owl: "M12 12q12-6 24 0v16q0 14-12 15-12-1-12-15ZM18 17a4 4 0 1 0 .1 0M30 17a4 4 0 1 0 .1 0M24 26l-2 3h4Z",
  bear: "M12 16a5 5 0 1 1 6-5q6-2 12 0a5 5 0 1 1 6 5q4 22-12 24-16-2-12-24ZM18 22v.1M30 22v.1M20 30q4-4 8 0-1 5-4 5t-4-5Z", hare: "M20 22q-8-14-4-18 6 0 6 17M28 22q8-14 4-18-6 0-6 17M14 32q0-12 10-12t10 12q0 10-10 10T14 32ZM20 29v.1M28 29v.1M24 35v2",
  "the fallen tree": "M5 34l32-12M9 40l32-12M5 34l4 6M37 22q6 0 4 6M18 29l-3-9M27 26l2-9", "the white rock": "M7 38l6-16 11-9 11 5 7 20ZM24 13l-4 14 8 11M20 27l-13 11", "the bend in the river": "M14 6q-6 12 8 18t6 18M26 6q-4 10 8 16t4 20", "the burnt pine": "M24 44V6M24 12l-8 6M24 12l8 6M24 22l-10 7M24 22l10 7M24 32l-6 4M24 32l6 4", "the old post": "M20 44V12l4-5 4 5v32ZM20 20h8M10 28l10-3M28 25l10 3", "the ferns": "M24 43q-2-20-14-28M24 43q2-20 14-28M24 43V12M16 27l-8 1M32 27l8 1M20 34l-9 4M28 34l9 4", "the little falls": "M10 10h28M14 10v22M20 10v26M27 10v24M33 10v22M7 40q5-6 10 0t10 0 10 0 6 0",
  m0: "M10 24q0-12 14-12t14 12ZM20 24v12q4 4 8 0V24M18 18v.1M28 17v.1", m1: "M24 44V22M24 22q-10-2-9-14 5 2 9-2 4 4 9 2 1 12-9 14ZM24 36l9-6", m2: "M20 44q6-14 2-24-2-10 6-12 8 0 7 8-2 6-7 4-4-3 0-6", m3: "M14 32a6 6 0 1 0 .1 0M27 35a6 6 0 1 0 .1 0M34 25a6 6 0 1 0 .1 0M16 32Q20 14 32 8M27 35Q26 20 32 8M34 25 32 8l8-2", m4: "M6 30q18-10 36 0-18 12-36 0ZM24 26q-8-8-4-16 4 2 4 6 0-4 4-6 4 8-4 16Z", m5: "M8 40q8-22 32-32M16 27l-6-6M22 20l0-9M28 15l9 3M19 24l8 6M12 33l7 3", m6: "M10 42q-4-34 14-36 18 2 14 36ZM17 20v3M31 20v3M24 22v8h-4M17 35q7 4 14 0", m7: "M24 5v5M14 14q10-8 20 0M11 22q13-8 26 0M11 30q13 8 26 0M14 38q10 8 20 0M11 22v8M37 22v8M22 34h4v4h-4Z", m8: "M7 26h34q-2 14-17 14T7 26ZM16 25q0-7 5-7t5 7M25 25q0-7 5-7t5 7M5 30l6-2M43 30l-6-2",
};
export const Art = memo(({ id, size = 48, color = "#e8dcc0", width = 2.6 }: { id: string; size?: number; color?: string; width?: number }) => <Svg width={size} height={size} viewBox="0 0 48 48"><Path d={ART[id] ?? "M12 12h24v24H12Z"} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>);

/* ---------------------------------------------------------------- Switches */
export const SWITCH_TINTS = ["#e2604c", "#5b9bd1", "#e6b83f", "#6fb27a"], TINT_NAMES = ["Red", "Blue", "Yellow", "Green"], SHAPE_NAMES = ["round", "square", "triangle", "star"], PLATES = ["K-7", "M-4", "T-9", "R-2", "K-4", "M-7", "T-2", "R-9"];
const SWITCH = ["M24 8a16 16 0 1 0 .1 0Z", "M10 10h28v28H10Z", "M24 7l18 32H6Z", "M24 5l5.600 12.500 13.400 1.500-10 9.200 2.800 13.300L24 34.800 12.200 41.500 15 28.200 5 19l13.400-1.500Z"];
export const SwitchMark = memo(({ shape, tint, size = 44, on }: { shape: number; tint: number; size?: number; on?: boolean }) => <Svg width={size} height={size} viewBox="0 0 48 48"><Path d={SWITCH[shape]} fill={SWITCH_TINTS[tint]} opacity={on === false ? 0.5 : 1} stroke={on ? "#fff3d2" : "#0f1c26"} strokeWidth={on ? 4 : 2} strokeLinejoin="round" /></Svg>);

/* ---------------------------------------------------------------- Waves */
export const WaveShape = memo(({ w, width = 380, height = 130, color = "#ffd58a" }: { w: { tall: number; wide: number; shift: number }; width?: number; height?: number; color?: string }) => {
  const n = 120, humps = 6 - w.wide, amp = 0.09 * w.tall, d = Array.from({ length: n + 1 }, (_, i) => { const x = i / n; return `${i ? "L" : "M"}${(x * width).toFixed(1)} ${(height * (0.5 - amp * Math.sin((x * humps + w.shift / 4) * Math.PI * 2))).toFixed(1)}`; }).join("");
  return <Svg width={width} height={height}><Rect width={width} height={height} rx={12} fill="#08161f" />{[1, 2, 3, 4, 5].map((i) => <SLine key={i} x1={0} x2={width} y1={(height * i) / 6} y2={(height * i) / 6} stroke="#17323f" />)}{[1, 2, 3, 4, 5, 6, 7].map((i) => <SLine key={i} y1={0} y2={height} x1={(width * i) / 8} x2={(width * i) / 8} stroke="#17323f" />)}<Path d={d} stroke={color} strokeWidth={9} opacity={0.18} fill="none" /><Path d={d} stroke={color} strokeWidth={3.5} fill="none" strokeLinejoin="round" /></Svg>;
});

/* ---------------------------------------------------------------- Crooked parts */
export function PartShape({ part, rot, size = 78, color = "#d9a441" }: { part: number; rot: number; size?: number; color?: string }) {
  let cells = PARTS[part].map(([x, y]) => [x, y]); for (let i = 0; i < rot; i++) cells = cells.map(([x, y]) => [-y, x]);
  const x0 = Math.min(...cells.map((c) => c[0])), y0 = Math.min(...cells.map((c) => c[1])), w = Math.max(...cells.map((c) => c[0])) - x0 + 1, h = Math.max(...cells.map((c) => c[1])) - y0 + 1, u = 12;
  return <Svg width={size} height={size} viewBox={`${-(4 * u - w * u) / 2} ${-(4 * u - h * u) / 2} ${4 * u} ${4 * u}`}>{cells.map(([x, y], i) => <Rect key={i} x={(x - x0) * u + 0.5} y={(y - y0) * u + 0.5} width={u - 1} height={u - 1} rx={2} fill={color} stroke="#fff3d2" strokeWidth={0.8} />)}</Svg>;
}

/* ---------------------------------------------------------------- Bottles and jars */
export const POTIONS = ["#5b8fd6", "#6fbf73", "#d65f8a", "#e0a33e", "#9a6fd0", "#e6e2d6"], POTION_NAMES = ["Blue", "Green", "Pink", "Amber", "Purple", "White"], BOTTLE_NAMES = ["round bottle", "tall bottle", "square bottle"], DOES_NAMES = ["perfectly still", "bubbling", "glowing", "smoking"], JAR_NAMES = ["round jar", "tall jar", "square tin"], DOUGH_NAMES = ["perfectly still", "bubbling", "still warm", "dusty"];
export const Bottle = memo(({ tint, shape, does, size = 74 }: { tint: number; shape: number; does: number; size?: number }) => {
  const c = POTIONS[tint], body = ["M22 26v-9h16v9q14 5 14 20a22 20 0 0 1-44 0q0-15 14-20Z", "M24 26v-12h12v12q6 3 6 9v29H18V35q0-6 6-9Z", "M24 26v-9h12v9h14v38H10V26Z"][shape], fill = ["M9 46q21-7 42 0a21 19 0 0 1-42 0Z", "M19 42q11-5 22 0v21H19Z", "M11 40q19-6 38 0v23H11Z"][shape];
  return (
    <Svg width={size} height={size} viewBox="0 0 60 70">
      {does === 2 ? <Circle cx={30} cy={44} r={28} fill={c} opacity={0.28} /> : null}
      <Path d={body} fill="#dfeef2" opacity={0.2} /><Path d={fill} fill={c} /><Path d={body} fill="none" stroke="#e9f3f5" strokeWidth={2.6} strokeLinejoin="round" /><Rect x={24} y={9} width={12} height={8} rx={2} fill="#9a6b42" />
      {does === 1 ? [[24, 52, 3], [32, 47, 4], [37, 55, 2.5], [28, 58, 2]].map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r} fill="none" stroke="#fff" strokeWidth={1.7} />) : null}
      {does === 2 ? <Path d="M30 40v10M25 45h10" stroke="#fffbe6" strokeWidth={2.6} strokeLinecap="round" /> : null}
      {does === 3 ? <Path d="M27 8q-6-4 0-8M34 8q-6-4 0-8" stroke="#dfe9ec" strokeWidth={2.6} fill="none" strokeLinecap="round" opacity={0.9} /> : null}
    </Svg>
  );
});

/* ---------------------------------------------------------------- The remembered picture, whole or in ninths */
export const Scene9 = memo(({ piece, rot = 0, size }: { piece?: number; rot?: number; size: number }) => {
  const x = piece === undefined ? 0 : (piece % 3) * 100, y = piece === undefined ? 0 : Math.floor(piece / 3) * 100, s = piece === undefined ? 300 : 100;
  return (
    <Svg width={size} height={size} viewBox={`${x} ${y} ${s} ${s}`} style={{ transform: [{ rotate: `${rot * 90}deg` }] }}>
      <Defs><LinearGradient id="sky9" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#16264a" /><Stop offset="0.62" stopColor="#c0735e" /><Stop offset="0.63" stopColor="#24566b" /><Stop offset="1" stopColor="#123140" /></LinearGradient></Defs>
      <Rect width={300} height={300} fill="url(#sky9)" />
      <Circle cx={232} cy={58} r={27} fill="#fff0c9" /><Circle cx={222} cy={52} r={5} fill="#e6cf98" /><Circle cx={240} cy={66} r={4} fill="#e6cf98" />
      <Path d="M30 40q14-14 28 0 14-10 24 4H22Z" fill="#8a7f95" /><Path d="M118 72l6 4 6-4M140 60l6 4 6-4" stroke="#1a1f2b" strokeWidth={3} fill="none" />
      <Path d="M0 172 L46 118 92 172Z" fill="#3a3550" /><Path d="M46 118l-10 16 10-4 10 5Z" fill="#e9e2dc" />
      <Path d="M120 188h96l-16 24h-62Z" fill="#8a3f34" /><Path d="M168 188V104" stroke="#3a2a20" strokeWidth={5} /><Path d="M172 108l44 70h-44Z" fill="#f0e6cf" /><Path d="M163 118v60h-30Z" fill="#d9a441" />
      <Path d="M232 88v90" stroke="#fff0c9" strokeWidth={3} strokeDasharray="8 9" /><Path d="M222 196h22M216 208h34M224 222h20" stroke="#fff0c9" strokeWidth={4} strokeLinecap="round" />
      <Path d="M0 236h176v14H0Z" fill="#6d4a2f" />{[14, 56, 98, 140].map((k) => <Path key={k} d={`M${k} 250v50h10v-50Z`} fill="#54381f" />)}
      <G><Circle cx={62} cy={196} r={10} fill="#e0a883" /><Path d="M50 236v-20q0-10 12-10t12 10v20Z" fill="#b9412f" /><Path d="M52 192q10-14 21 2-10-4-21-2Z" fill="#3a2018" /></G>
      <G><Circle cx={98} cy={192} r={10} fill="#a8703f" /><Path d="M86 236v-24q0-10 12-10t12 10v24Z" fill="#3f6f8a" /><Path d="M88 188q8-13 21 1l-4 4Z" fill="#1d1a1e" /></G>
      <Path d="M74 216q6 8 12 0" stroke="#ffd58a" strokeWidth={3} fill="none" /><Ellipse cx={258} cy={262} rx={22} ry={8} fill="#7fb7b3" /><Path d="M278 262l14-9v18Z" fill="#7fb7b3" /><Circle cx={246} cy={260} r={2} fill="#0f1c26" />
      <Path d="M120 268q12-8 24 0t24 0M190 286q12-8 24 0t24 0" stroke="#7fb7c4" strokeWidth={3} fill="none" strokeLinecap="round" />
    </Svg>
  );
});
export const FlowerMark = memo(({ open, tint, window: win, size = 66 }: { open: boolean; tint: string; window?: boolean; size?: number }) => win
  ? <Svg width={size} height={size} viewBox="0 0 60 60"><Path d="M8 56V24L30 6l22 18v32Z" fill="#5a4636" /><Path d="M4 26 30 4l26 22" stroke="#8a4a3a" strokeWidth={5} fill="none" strokeLinejoin="round" /><Rect x={19} y={28} width={22} height={20} rx={2} fill={open ? "#ffd27a" : "#1b2b36"} stroke="#d9c49a" strokeWidth={2.5} /><Path d="M30 28v20M19 38h22" stroke="#d9c49a" strokeWidth={2} />{open ? <Circle cx={30} cy={38} r={24} fill="#ffd27a" opacity={0.2} /> : null}</Svg>
  : <Svg width={size} height={size} viewBox="0 0 60 60"><Ellipse cx={30} cy={47} rx={24} ry={8} fill="#3f7d56" />{open ? <>{[0, 1, 2, 3, 4, 5, 6].map((i) => <Ellipse key={i} cx={30} cy={16} rx={7} ry={14} fill={tint} stroke="#fff3e6" strokeWidth={1} transform={`rotate(${-72 + i * 24} 30 42)`} />)}<Circle cx={30} cy={38} r={7} fill="#ffe08a" /></> : <Path d="M30 16q11 12 5 28H25q-6-16 5-28Z" fill={tint} opacity={0.55} stroke="#24483a" strokeWidth={2} />}</Svg>);
