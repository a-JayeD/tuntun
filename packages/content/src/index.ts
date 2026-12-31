import type { ChapterDef } from "@tuntun/engine";
import { chapter01 } from "./chapters/ch01";
import { chapter02 } from "./chapters/ch02";
import { chapter03 } from "./chapters/ch03";
import { chapter04 } from "./chapters/ch04";
import { chapter05 } from "./chapters/ch05";
export * from "./registry";
export * from "./journal";
export * from "./bangla";
/** Only chapters with real content are here. Adding chapter 6 means adding one file and one line. */
export const CHAPTERS: ChapterDef[] = [chapter01, chapter02, chapter03, chapter04, chapter05];
