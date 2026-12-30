import { ACCENTS, HAIR_COLOURS, type Look, OUTFITS, SKINS } from "@tuntun/protocol";
import { memo } from "react";
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect } from "react-native-svg";

/** Hair, in the same order as HAIR_STYLES, as a shape behind the head and one in front. */
const HAIR: { back?: string; front: string; curls?: boolean; bun?: boolean }[] = [
  { front: "M29 47c-1-18 9-26 21-26s22 8 21 26c-3-9-7-13-10-14-6 3-16 4-22 0-4 2-8 6-10 14Z" },
  { front: "M28 49c-3-20 9-29 22-29s25 9 22 29c-3-4-4-9-5-13-8 1-18 0-24-5-4 5-10 9-15 18Z", back: "M27 50c-2 14 2 20 6 22h34c4-2 8-8 6-22Z" },
  { front: "M27 52c-3-21 9-32 23-32s26 11 23 32c-4-6-6-11-7-16-10 0-20-3-26-8-2 9-7 15-13 24Z", back: "M25 48c-4 24 0 36 6 42h38c6-6 10-18 6-42Z" },
  { front: "", curls: true },
  { front: "M29 46c0-17 9-25 21-25s21 8 21 25c-4-8-9-11-13-12-6 2-11 2-16 0-4 1-9 4-13 12Z", bun: true },
  { front: "M30 44c0-14 8-20 20-20s20 6 20 20c-2-5-5-8-8-9-7 2-17 2-24 0-3 1-6 4-8 9Z" },
  { front: "M28 49c-3-19 9-28 22-28s25 9 22 28c-3-6-6-10-8-13-8 2-20 2-28 0-2 3-5 7-8 13Z", back: "M28 48c-7 10-7 28-3 36 3 2 7 1 8-2-2-8-1-18 1-26M72 48c7 10 7 28 3 36-3 2-7 1-8-2 2-8 1-18-1-26" },
  { front: "M30 42c2-14 8-19 20-19s18 5 20 19c-2-3-3-5-5-6-9-3-21-3-30 0-2 1-3 3-5 6Z" },
];
export const Portrait = memo(function Portrait({ look, size = 48, ring, dim }: { look: Look; size?: number; ring?: string; dim?: boolean }) {
  const skin = SKINS[look.skin] ?? SKINS[0], hair = HAIR_COLOURS[look.hairColour] ?? HAIR_COLOURS[0], h = HAIR[look.hair] ?? HAIR[0], o = OUTFITS.find((x) => x.id === look.outfit) ?? OUTFITS[0], accent = ACCENTS[look.accent] ?? ACCENTS[0], w = look.build === 0 ? 0.9 : look.build === 2 ? 1.12 : 1;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" opacity={dim ? 0.45 : 1} accessibilityElementsHidden importantForAccessibility="no">
      <Defs><ClipPath id="disc"><Circle cx={50} cy={50} r={46} /></ClipPath></Defs>
      <Circle cx={50} cy={50} r={48} fill={ring ?? "#d9a441"} /><Circle cx={50} cy={50} r={45} fill="#1c3c4b" />
      <G clipPath="url(#disc)">
        <Circle cx={64} cy={30} r={26} fill="#295363" />
        {h.back ? <Path d={h.back} fill={hair} /> : null}{h.bun ? <Circle cx={50} cy={17} r={9} fill={hair} /> : null}
        <Path d={`M${50 - 31 * w} 104c1-20 12-28 ${31 * w}-28s${30 * w} 8 ${31 * w} 28Z`} fill={o.top} /><Path d="M43 66h14v13c-4 4-10 4-14 0Z" fill={skin} /><Path d="M43 71c4 4 10 4 14 0v3c-4 4-10 4-14 0Z" fill="#000" opacity={0.14} />
        {look.extra === 2 ? <Path d="M35 77c8 6 22 6 30 0l3 7c-10 7-26 7-36 0Z" fill={accent} /> : <Path d="M41 77 50 88l9-11" stroke={o.trim} strokeWidth={4} fill="none" />}
        <Ellipse cx={29.5} cy={51} rx={4} ry={5} fill={skin} /><Ellipse cx={70.5} cy={51} rx={4} ry={5} fill={skin} /><Ellipse cx={50} cy={49} rx={20.5} ry={22.5} fill={skin} />
        <Ellipse cx={42} cy={50} rx={3} ry={4} fill="#17120f" /><Ellipse cx={58} cy={50} rx={3} ry={4} fill="#17120f" /><Circle cx={43} cy={48.5} r={1.1} fill="#fff" /><Circle cx={59} cy={48.5} r={1.1} fill="#fff" />
        <Circle cx={36.5} cy={57} r={3.4} fill="#e2664f" opacity={0.42} /><Circle cx={63.5} cy={57} r={3.4} fill="#e2664f" opacity={0.42} />
        {look.face === 1 ? <Path d="M44 60c3 5 9 5 12 0Z" fill="#7d2f28" /> : <Path d="M45 60.500c3 3 7 3 10 0" stroke="#7d2f28" strokeWidth={2} strokeLinecap="round" fill="none" />}
        {look.face === 2 ? [40, 44, 56, 60].map((x) => <Circle key={x} cx={x} cy={55.5 + (x % 3) * 0.6} r={0.7} fill="#8a4a30" opacity={0.7} />) : null}
        {h.curls ? [[33, 36], [40, 28], [50, 25], [60, 28], [67, 36], [30, 45], [70, 45], [45, 33], [55, 33]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={7.5} fill={hair} />) : <Path d={h.front} fill={hair} />}
        {look.extra === 1 ? <G stroke="#c9973f" strokeWidth={2} fill="none"><Circle cx={42} cy={50} r={7} /><Circle cx={58} cy={50} r={7} /><Path d="M49 50h2" /></G> : null}
        {look.extra === 4 ? <G><Rect x={36} y={30} width={28} height={8} rx={4} fill="#6b4a30" /><Circle cx={43} cy={34} r={5} fill="#8fd6e0" stroke="#c9973f" strokeWidth={1.5} /><Circle cx={57} cy={34} r={5} fill="#8fd6e0" stroke="#c9973f" strokeWidth={1.5} /></G> : null}
      </G>
    </Svg>
  );
});
