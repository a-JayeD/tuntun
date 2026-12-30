import type { Mechanic } from "../types";
import * as ch1 from "./ch1";
import * as ch2 from "./ch2";
import * as ch3 from "./ch3";
import * as ch4 from "./ch4";
import * as ch5 from "./ch5";
export const MECHANICS: Mechanic[] = [
  ch1.chime, ch1.flood, ch1.fuses, ch1.glyphs, ch1.lens, ch1.beacon,
  ch2.camp, ch2.ravine, ch2.cave, ch2.radio, ch2.tower,
  ch3.market, ch3.service, ch3.goat, ch3.torn, ch3.twotone,
  ch4.evidence, ch4.contradict, ch4.timeline, ch4.reel, ch4.theory, ch4.clockwork,
  ch5.checkin, ch5.thennow, ch5.lift, ch5.waltz, ch5.letters, ch5.heart,
];
