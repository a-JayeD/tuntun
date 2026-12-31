import type { ChapterDef } from "@tuntun/engine";
import { chapter01 } from "./chapters/ch01";
import { chapter02 } from "./chapters/ch02";
import { chapter03 } from "./chapters/ch03";
import { chapter04 } from "./chapters/ch04";
import { chapter05 } from "./chapters/ch05";
import { chapter06 } from "./chapters/ch06";
import { chapter07 } from "./chapters/ch07";
import { chapter08 } from "./chapters/ch08";
import { chapter09 } from "./chapters/ch09";
import { chapter10 } from "./chapters/ch10";
import { chapter11 } from "./chapters/ch11";
import { chapter12 } from "./chapters/ch12";
import { chapter13 } from "./chapters/ch13";
import { chapter14 } from "./chapters/ch14";
import { chapter15 } from "./chapters/ch15";
import { chapter16 } from "./chapters/ch16";
import { chapter17 } from "./chapters/ch17";
import { chapter18 } from "./chapters/ch18";
export * from "./registry";
export * from "./journal";
export * from "./bangla";
/** The whole story, in order. */
export const CHAPTERS: ChapterDef[] = [chapter01, chapter02, chapter03, chapter04, chapter05,
  chapter06, chapter07, chapter08, chapter09, chapter10, chapter11, chapter12, chapter13, chapter14, chapter15, chapter16, chapter17, chapter18];
