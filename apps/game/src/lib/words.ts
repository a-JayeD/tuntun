import { type Phrase, bangla } from "@tuntun/content";
import { useSession } from "../state/session";

/** A line of the story, or an instruction, in this player's mix of languages. Lines without a Bangla version stay English. */
export const words = (english: string) => (useSession.getState().settings.access.bangla ? bangla(english) : english);
/** The same for the game's own instructions, which are known to have one. */
export const tell = (p: Phrase) => words(p);
