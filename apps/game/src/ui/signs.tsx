import { memo } from "react";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";

/* Everything here is drawn on a 48 by 48 square with a stone-cut line. */
interface P { size?: number; color?: string; width?: number }
const Line = ({ d, size = 48, color = "#e8dcc0", width = 3 }: P & { d: string }) => <Svg width={size} height={size} viewBox="0 0 48 48"><Path d={d} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;

/** The stair carvings. Close cousins on purpose: "a circle with a dot" is not enough of a description. */
const GLYPHS = [
  "M24 10a14 14 0 1 0 .1 0M24 23v2", "M24 10a14 14 0 1 0 .1 0M10 24h28", "M24 10a14 14 0 1 0 .1 0M24 10v28", "M24 8 40 38H8Z", "M24 8 40 38H8ZM16 24h16", "M8 10h32L24 40Z",
  "M8 18q8-9 16 0t16 0M8 31q8-9 16 0t16 0", "M8 14q8-9 16 0t16 0M8 25q8-9 16 0t16 0M8 36q8-9 16 0t16 0", "M24 8v32M12 8v10q0 8 12 8t12-8V8", "M24 40V8M14 18 24 8l10 10", "M24 40V8M14 18 24 8l10 10M14 30l10-10 10 10", "M14 8v32M34 8v32M14 16h20M14 26h20M14 36h20",
  "M25 25a3 3 0 1 1-3-4 8 8 0 1 1-4 12 14 14 0 1 1 20-6", "M12 8h24L12 40h24Z", "M12 8h24L12 40h24ZM17 24h14", "M32 9a17 17 0 1 0 0 30 13 13 0 0 1 0-30Z", "M32 9a17 17 0 1 0 0 30 13 13 0 0 1 0-30ZM37 24h.1", "M24 12v28M12 28q0 12 12 12t12-12M16 19h16M24 6a3 3 0 1 0 .1 0",
  "M8 24q16-18 32 0-16 18-32 0ZM24 21a3 3 0 1 0 .1 0", "M8 24q16-18 32 0-16 18-32 0Z", "M10 38 24 10l14 28M17 38l7-13 7 13", "M24 8v32M24 16l-9-6M24 16l9-6M24 25l-11-6M24 25l11-6M24 34l-9-5M24 34l9-5", "M28 6 14 26h10l-4 16 15-21H25Z", "M10 10l28 28M38 10 10 38M10 24h28",
];
export const Glyph = memo(({ id, ...p }: P & { id: number }) => <Line d={GLYPHS[id]} {...p} />);
/** Marks on the tide wheels. */
const TIDE = ["M8 30q8-10 16 0t16 0", "M8 22q8-10 16 0t16 0M8 34q8-10 16 0t16 0", "M24 38V12M14 21 24 11l10 10", "M24 10v26M14 27l10 10 10-10", "M24 14a10 10 0 1 0 .1 0", "M30 10a15 15 0 1 0 0 28 12 12 0 0 1 0-28Z", "M24 7 28 20h13L30.5 28 34.5 41 24 33 13.5 41 17.5 28 7 20h13Z", "M10 24q14-15 24 0-10 15-24 0ZM34 24l7-8v16Z"];
export const TIDE_NAMES = ["one wave", "two waves", "rising", "falling", "ring", "moon", "star", "fish"];
export const Tide = memo(({ id, ...p }: P & { id: number }) => <Line d={TIDE[id]} {...p} />);
const PAINT: Record<string, string> = {
  fish: "M7 24q15-17 27 0-12 17-27 0ZM34 24l8-8v16ZM15 22v.1", sun: "M24 16a8 8 0 1 0 .1 0M24 5v5M24 38v5M5 24h5M38 24h5M11 11l3 3M34 34l3 3M37 11l-3 3M14 34l-3 3", hand: "M16 42V24M16 28V14M21 27V9M27 27V9M32 28V13M32 34l8-9M16 42h16V26", spiral: "M25 25a3 3 0 1 1-3-4 8 8 0 1 1-4 12 14 14 0 1 1 20-6",
  bird: "M4 19q9-11 20 5 11-16 20-5M24 24v10M18 40l6-6 6 6", boat: "M6 30h36l-6 10H12ZM24 30V6M27 8l12 18H27", moon: "M32 9a17 17 0 1 0 0 30 13 13 0 0 1 0-30Z", eye: "M6 24q18-20 36 0-18 20-36 0ZM24 19a5 5 0 1 0 .1 0",
  shell: "M24 40 8 20q4-10 16-11 12 1 16 11ZM24 40V9M24 40 15 12M24 40l9-28", wave: "M6 14q6-7 12 0t12 0 12 0M6 25q6-7 12 0t12 0 12 0M6 36q6-7 12 0t12 0 12 0", star: "M24 6l4.5 13H42L31 27.5 35 41 24 33 13 41 17 27.5 6 19h13.500Z",
};
export const Paint = memo(({ id, ...p }: P & { id: string }) => <Line d={PAINT[id] ?? "M8 8l32 32"} {...p} />);

/* ---------------------------------------------------------------- The kitchen */
type Bit = [d: string, fill: string];
const FOOD: Record<string, Bit[]> = {
  bread: [["M8 22q0-10 16-10t16 10q0 5-3 6v9H11v-9q-3-1-3-6Z", "#c98a45"], ["M13 23q0-6 11-6t11 6q0 4-3 5v5H16v-5q-3-1-3-5Z", "#eac48a"]],
  butter: [["M7 26 18 17h23v12l-9 8H7Z", "#e7b83f"], ["M7 26h25v11H7Z", "#f7dc7c"], ["M7 26 18 17h23l-9 9Z", "#fbeaa9"]],
  fish: [["M5 24q14-16 27 0-13 16-27 0ZM30 24l12-9v18Z", "#6f9fb3"], ["M8 26q12 8 21 0-9 10-21 0Z", "#c8dfe4"], ["M12 22a1.6 1.6 0 1 0 .1 0", "#14252d"]],
  leek: [["M21 24h6l2 17H19Z", "#eef0d6"], ["M21 27 12 7l9 7 3-10 3 10 9-7-9 20Z", "#5f9a4a"], ["M22 26 24 9l2 17Z", "#8fc46a"]],
  salt: [["M16 17h16l3 24H13Z", "#d9e3e6"], ["M16 17q0-9 8-9t8 9Z", "#7e98a3"], ["M18 27h12v7H18Z", "#ffffff"]],
  pumpkin: [["M24 15q19-4 19 11T24 41 5 26t19-11Z", "#d9742b"], ["M24 14q9 0 9 13t-9 14-9-14 9-13Z", "#ee9640"], ["M22 16q-1-7 5-9l2 3q-3 2-2 6Z", "#5a7d3a"]],
  onion: [["M24 9q2 7 9 10 9 5 7 13-3 9-16 9T8 32q-2-8 7-13 7-3 9-10Z", "#b46a7d"], ["M24 14q-1 6-6 11-4 9 6 16 10-7 6-16-5-5-6-11Z", "#d79aa8"]],
  cream: [["M15 14h18l-2 6 4 6v13q0 3-3 3H16q-3 0-3-3V26l4-6Z", "#cfe0e6"], ["M14 28h20v11q0 2-2 2H16q-2 0-2-2Z", "#fffaf0"], ["M15 9h18v5H15Z", "#5b8ca0"]],
  egg: [["M24 7q12 6 13 20 0 14-13 14T11 27Q12 13 24 7Z", "#f1ddc2"], ["M20 15q-5 5-5 12 2-9 8-12Z", "#fffaf0"]],
  potato: [["M12 14q12-9 23 2 10 13-1 22-13 7-22-3-9-11 0-21Z", "#b68a55"], ["M17 21v.1M29 18v.1M31 30v.1M19 33v.1", "#7a5831"], ["M15 17q7-6 14-1-9 0-15 8-1-4 1-7Z", "#d1a874"]],
  flour: [["M12 14q12 4 24 0 6 14 2 27H10q-4-13 2-27Z", "#e6dcc6"], ["M12 14q-2-5 2-7 10 4 20 0 4 2 2 7-12 4-24 0Z", "#c6b792"], ["M18 25h12v8H18Z", "#b8743f"]],
  honey: [["M12 17h24q3 4 3 10 0 14-6 14H15q-6 0-6-14 0-6 3-10Z", "#e39a24"], ["M13 9h22v8H13Z", "#8a5a30"], ["M14 23h8v10h-7Z", "#f8cf6a"]],
  prawn: [["M38 13Q14 6 10 24q-1 12 11 16l3-5q-7-3-6-9 3-9 20-7Z", "#e8825f"], ["M21 40l-8 4 1-7ZM15 18l5 5M21 14l4 6M28 13l2 6", "#c65a3e"], ["M34 15a1.4 1.4 0 1 0 .1 0", "#2a1410"]],
  pepper: [["M23 15q14-6 15 6-1 14-13 21-13-4-15-19-1-13 13-8Z", "#c8392f"], ["M15 19q-3 8 4 17-9-6-8-14 1-4 4-3Z", "#ea7a63"], ["M21 16q-2-8 6-11l2 3q-5 2-3 8Z", "#4d7f3b"]],
  lemon: [["M6 24q4-14 18-14t17 13l2 2-2 2q-4 12-17 12T6 24Z", "#eecb3a"], ["M12 20q5-7 13-6-9 1-12 9Z", "#fbeb93"]],
};
export const FOODS = Object.keys(FOOD);
export const Food = memo(({ id, size = 40 }: { id: string; size?: number }) => <Svg width={size} height={size} viewBox="0 0 48 48">{(FOOD[id] ?? []).map(([d, f], i) => <Path key={i} d={d} fill={f} stroke={/^M[\d .]+v\.1/.test(d) || /l5 5M/.test(d) ? f : undefined} strokeWidth={2} strokeLinecap="round" />)}</Svg>);
export const Pot = memo(({ kind, stage, size = 78 }: { kind: "pot" | "pan" | "oven"; stage: number; size?: number }) => {
  const heat = ["#2b4657", "#7fa7b5", "#d6a23c", "#e9b94a", "#4a2a22"][Math.max(0, stage)], on = stage >= 0, puff = stage >= 1 ? stage : 0;
  return (
    <Svg width={size} height={size} viewBox="0 0 78 78">
      {kind === "oven" ? <G><Rect x={9} y={18} width={60} height={50} rx={6} fill="#4a5a63" /><Rect x={17} y={31} width={44} height={29} rx={4} fill={on ? heat : "#13222c"} /><Circle cx={20} cy={24} r={2.5} fill="#d9a441" /><Circle cx={29} cy={24} r={2.5} fill="#d9a441" /><Path d="M22 36h34" stroke="#c9d3d7" strokeWidth={3} strokeLinecap="round" /></G>
        : kind === "pan" ? <G><Path d="M10 46h44q0 12-12 12H22q-12 0-12-12Z" fill="#33454f" /><Path d="M53 47l20-7" stroke="#8a5a30" strokeWidth={6} strokeLinecap="round" /><Ellipse cx={32} cy={46} rx={22} ry={6} fill={on ? heat : "#20313b"} /></G>
        : <G><Path d="M13 34h52v18q0 14-14 14H27q-14 0-14-14Z" fill="#b8743f" /><Path d="M8 38h7M63 38h7" stroke="#d9a441" strokeWidth={5} strokeLinecap="round" /><Ellipse cx={39} cy={34} rx={26} ry={7} fill={on ? heat : "#20313b"} /></G>}
      {Array.from({ length: puff }, (_, i) => <Path key={i} d={`M${25 + i * 9} ${kind === "oven" ? 16 : 27}q-6-6 0-10t0-9`} stroke={stage === 4 ? "#6d6d6d" : "#dfe9ec"} strokeWidth={stage === 4 ? 4 : 2.5} opacity={0.8} fill="none" strokeLinecap="round" />)}
    </Svg>
  );
});

/* ---------------------------------------------------------------- Hotel curios */
const CURIO: Record<string, string> = {
  vase: "M18 7h12l-2 8q11 7 9 17-2 9-13 9t-13-9q-2-10 9-17Z", clock: "M24 6a15 15 0 1 1 0 30 15 15 0 0 1 0-30ZM13 36h22v6H13Z", book: "M8 11q9-4 16 2 7-6 16-2v26q-9-4-16 2-7-6-16-2Z", shell: "M24 41 6 21q4-13 18-14 14 1 18 14Z", candle: "M19 18h10v23H19ZM24 5q5 6 0 11-5-5 0-11Z", frame: "M8 8h32v32H8ZM15 15v18h18V15Z", boat: "M5 30h38l-7 11H12ZM22 28V6L9 28ZM26 28V11l12 17Z", teapot: "M13 18h20q6 6 4 15-3 7-14 7T9 33q-2-9 4-15ZM17 14q6-7 12 0ZM36 21q9-4 7 6-1 6-6 6M10 24 3 17",
};
const TINT: Record<string, string> = { blue: "#5b9bd1", green: "#63a879", gold: "#dfae48", red: "#d2604c" };
export interface CurioLook { shape: string; colour: string; mark: string }
export const Curio = memo(({ it, size = 46, ghost }: { it: CurioLook; size?: number; ghost?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 48 48" opacity={ghost ? 0.55 : 1}>
    <Path d={CURIO[it.shape]} fill={TINT[it.colour] ?? "#999"} fillRule="evenodd" stroke="#0f1c26" strokeWidth={1.5} strokeLinejoin="round" />
    {it.shape === "clock" ? <Path d="M24 13v9l6 4" stroke="#0f1c26" strokeWidth={2.5} fill="none" strokeLinecap="round" /> : null}
    {it.mark === "striped" ? <Path d="M13 24h22M14 30h20" stroke="#fff8e6" strokeWidth={2.6} /> : it.mark === "cracked" ? <Path d="M27 12l-5 8 5 5-4 8 3 7" stroke="#0f1c26" strokeWidth={2.2} fill="none" strokeLinejoin="round" /> : null}
  </Svg>
));
