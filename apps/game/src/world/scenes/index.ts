import type { SceneDef } from "../builder";
import { ab } from "./ab";
import { ct } from "./ct";
import { ht } from "./ht";
import { isl } from "./isl";
import { pt } from "./pt";
import { story1 } from "./story1";
import { story2 } from "./story2";
import { story3 } from "./story3";

export const SCENES: Record<string, SceneDef> = { ...ab, ...isl, ...pt, ...ct, ...ht, ...story1, ...story2, ...story3 };
