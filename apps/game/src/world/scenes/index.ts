import type { SceneDef } from "../builder";
import { ab } from "./ab";
import { ct } from "./ct";
import { ht } from "./ht";
import { isl } from "./isl";
import { pt } from "./pt";

export const SCENES: Record<string, SceneDef> = { ...ab, ...isl, ...pt, ...ct, ...ht };
