export interface JournalEntry { id: string; chapter: number; kind: "clue" | "message" | "memory" | "summary"; title: string; text: string }
const j = (id: string, chapter: number, kind: JournalEntry["kind"], title: string, text: string): JournalEntry => ({ id, chapter, kind, title, text });
export const JOURNAL: JournalEntry[] = [
  j("postcard", 1, "message", "The wet postcard", "“When the lights disappear, find the place where our voices began.” No name. No stamp."),
  j("tuntun-wakes", 1, "memory", "Hello, small thing", "A brass bird with a dent and mismatched eyes. It answers to Tuntun, because that is what it said."),
  j("keepers-two", 1, "clue", "Two hands", "Every page of the keepers' journal is written by one person and answered by another. There were always two."),
  j("first-station", 1, "clue", "Eighteen lights", "For a few seconds the beam showed eighteen stations along the edge of the world. “A connection is only as strong as the people willing to keep it alive.”"),
  j("ch1-summary", 1, "summary", "Chapter 1: The Lighthouse at Low Tide", "We came for a weekend. We were separated by a wave, introduced to a bird, and relit a lighthouse by shouting down a pipe."),
  j("island-breathes", 2, "clue", "The trees lean", "The forest moves when we move. It isn't following us. It is keeping us company."),
  j("second-light", 2, "message", "The old recording", "“The second light is not where you think it is.” The mark on the map moved half an inch, towards a drawing of a lantern."),
  j("ch2-summary", 2, "summary", "Chapter 2: The Island That Breathes", "Eleven minutes of sailing, one crab, one rope, six wires. The island had been holding the mast up all by itself."),
  j("marguerite", 3, "clue", "M. and the bird", "A photograph: Marguerite Vale, laughing, with Tuntun on her shoulder, new and undented. “Third station. E. took this and got flour on the lens.”"),
  j("third-station", 3, "clue", "Low, then high", "The two-tone song is how stations signed off. One low, the next one high. It means: I heard you."),
  j("ch3-summary", 3, "summary", "Chapter 3: The Last Lantern", "We ran a restaurant. We lost a menu to a goat. People have somewhere to be on Tuesdays."),
  j("finch", 4, "clue", "Thirty years of Thursdays", "Odalys Finch stops the clock by hand every night because of what comes through when it runs. Mrs Pell leaves soup."),
  j("inventors", 4, "clue", "Eskil Arne and Marguerite Vale", "The two inventors. “If it ever happens again, we shut it down. Better silence than that.” The rest is at the Bellwether."),
  j("ch4-summary", 4, "summary", "Chapter 4: The Missing Hour", "Nobody stole the hour. Somebody gave it up, every night, to keep a town out of the sea. The cat was guilty of something else."),
  j("quiet-tide", 5, "clue", "The Quiet Tide", "Built after nineteen boats followed a false message into the dark. It swallows anything that might hurt someone. It cannot tell a lie from a lullaby."),
  j("ch5-summary", 5, "summary", "Chapter 5: The Rooms That Remember", "We checked in. We danced. We delivered three letters forty years late. All eighteen stations together could teach the Tide the difference."),
];
export interface Keepsake { id: string; chapter: number; name: string; text: string }
const k = (id: string, chapter: number, name: string, text: string): Keepsake => ({ id, chapter, name, text });
export const KEEPSAKES: Keepsake[] = [
  k("k-paddle", 1, "Volume Nine", "The good encyclopedia, Owl to Porridge. Makes a surprisingly good paddle."),
  k("k-photo", 1, "Two keepers, squinting", "A photograph of two people on a gallery rail, both pointing at the other to say: it was their idea."),
  k("k-shell", 2, "The best shell", "Hold it to your ear. It isn't the sea. It is somebody eating a sandwich, forty years ago."),
  k("k-handprint", 2, "Two hands in ochre", "A flake of painted stone. One big hand, one small. The small one has six fingers, or a very enthusiastic artist."),
  k("k-spoon", 3, "The good spoon", "Bent, scratched, perfectly balanced. Engraved: “M. — give it BACK.”"),
  k("k-menu", 3, "The first menu", "Three dishes, two spelled wrong, one crossed out with real anger. Priced in hugs, buttons and coins."),
  k("k-swallow", 4, "A tin swallow", "Half of a pair. It fits against another one, beak to beak."),
  k("k-teacup", 4, "The cup with the chip", "Thursday's cup. Washed so many times that the roses have nearly gone."),
  k("k-luggage", 5, "A hotel sticker", "“BELLWETHER — We'll Remember You.” It was meant kindly."),
  k("k-key17", 5, "Key to Room Seventeen", "There is no Room Seventeen on any plan of the hotel."),
];
export interface Achievement { id: string; name: string; text: string }
export const ACHIEVEMENTS: Achievement[] = [
  { id: "first-light", name: "First Light", text: "Relight the Aster Bay lighthouse." },
  { id: "rescued", name: "Best at Radio", text: "Be rescued from the island that breathes." },
  { id: "full-house", name: "Full House", text: "Feed all of Pell Harbour." },
  { id: "case-closed", name: "The Cat Was Innocent (Mostly)", text: "Find the missing hour." },
  { id: "checked-out", name: "Late Checkout", text: "Restart the heart of the Bellwether." },
  { id: "steady-hands", name: "Steady Hands", text: "Finish any chapter without a single mistake." },
  { id: "aster-bay-keepsakes", name: "Beachcombers", text: "Find every keepsake in Chapter 1." },
  { id: "island-keepsakes", name: "Finders", text: "Find every keepsake in Chapter 2." },
  { id: "harbour-keepsakes", name: "Regulars", text: "Find every keepsake in Chapter 3." },
  { id: "square-keepsakes", name: "Private Eyes", text: "Find every keepsake in Chapter 4." },
  { id: "bellwether-keepsakes", name: "Lost Property", text: "Find every keepsake in Chapter 5." },
  { id: "equal-weight", name: "Equal Weight", text: "Finish a chapter in which both of you did about half the work." },
];
export const NPCS: Record<string, string> = { narrator: "", tuntun: "Tuntun", orsolo: "Orsolo", pell: "Mrs Pell", wren: "Wren", bastian: "Bastian", ilka: "Ilka", goat: "The Admiral", magistrate: "Magistrate", cat: "Magistrate", finch: "Odalys Finch", recording: "A recording", receptionist: "The Receptionist", merchant: "Stallholder", arkwright: "Arkwright", clerk: "The night clerk", captain: "Captain Sorrel", cook: "The cook", sailor: "A sailor", baker: "The baker", box: "The box" };
/** Quick phrases double as an alternative to voice. */
export const QUICK_PHRASES = [
  { id: "wait", text: "Wait!" }, { id: "go", text: "Go now!" }, { id: "yes", text: "Yes!" }, { id: "no", text: "No, not that one." }, { id: "again", text: "Say that again?" }, { id: "help", text: "I need help!" },
  { id: "look", text: "Come and look at this." }, { id: "ready", text: "I'm ready." }, { id: "count", text: "Three… two… one…" }, { id: "sorry", text: "That was me. Sorry." }, { id: "nice", text: "We are brilliant." }, { id: "left", text: "Left a bit." }, { id: "right", text: "Right a bit." }, { id: "safe", text: "That one is safe." }, { id: "danger", text: "Don't touch that!" },
];
