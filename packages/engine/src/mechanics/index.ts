import type { Mechanic } from "../types";
import * as ch1 from "./ch1";
import * as ch2 from "./ch2";
import * as ch3 from "./ch3";
import * as ch4 from "./ch4";
import * as ch5 from "./ch5";
import * as s1 from "./story1";
import * as s2 from "./story2";
export const MECHANICS: Mechanic[] = [
  ch1.chime, ch1.flood, ch1.fuses, ch1.glyphs, ch1.lens, ch1.beacon,
  ch2.camp, ch2.ravine, ch2.cave, ch2.radio, ch2.tower,
  ch3.market, ch3.service, ch3.goat, ch3.torn, ch3.twotone,
  ch4.evidence, ch4.contradict, ch4.timeline, ch4.reel, ch4.theory, ch4.clockwork,
  ch5.checkin, ch5.thennow, ch5.lift, ch5.waltz, ch5.letters, ch5.heart,
  s1.launch, s1.pilot, s1.juggle, s1.signal, s1.stack, s1.sneak, s1.bloom, s1.blueprint, s1.echo,
  s2.rails, s2.match, s2.mosaic, s2.untangle, s2.brew, s2.level, s2.forks, s2.labyrinth, s2.defend, s2.photo, s2.recall,
];
