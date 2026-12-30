export interface ChapterEntry {
  number: number;
  id: string;
  title: string;
  category: string;
  premise: string;
  connection: string;
  status: "playable" | "upcoming";
  unlock: { requires: number | null };
  station: { x: number; y: number; name: string };
  plannedAssets: string[];
}
const e = (number: number, id: string, title: string, category: string, station: [number, number, string], premise: string, connection: string, plannedAssets: string[]): ChapterEntry => ({
  number, id, title, category, premise, connection, plannedAssets, status: number <= 5 ? "playable" : "upcoming", unlock: { requires: number === 1 ? null : number - 1 }, station: { x: station[0], y: station[1], name: station[2] },
});
/** The whole journey. Chapters 6-18 are planned, not built: they carry story and structure but no playable content. */
export const CHAPTER_REGISTRY: ChapterEntry[] = [
  e(1, "lighthouse", "The Lighthouse at Low Tide", "Escape Together", [0.14, 0.66, "Aster Bay"], "A storm, a wave and a failed light trap two travellers at opposite ends of an old lighthouse, with only a speaking tube between them.", "The first station. Its beam shows, for a few seconds, that seventeen others still exist.", ["scene/ab_*", "music/ch1"]),
  e(2, "island", "The Island That Breathes", "Survival", [0.24, 0.8, "The Breathing Isle"], "Shipwrecked on an island whose forest leans with their footsteps, the pair must eat, shelter, and raise a signal before the storm arrives.", "An abandoned research station. The island itself has been holding the mast upright.", ["scene/isl_*", "music/ch2"]),
  e(3, "lantern", "The Last Lantern", "Restaurant and Cooking", [0.34, 0.62, "Pell Harbour"], "A battered harbour town needs somewhere to be together. They reopen its only restaurant, one shouted order at a time.", "Marguerite Vale, co-inventor of the Threadway, ran this kitchen and hid the call-and-answer signal in a recipe.", ["scene/pt_*", "music/ch3"]),
  e(4, "hour", "The Missing Hour", "Detective Mystery", [0.4, 0.5, "Clock Square"], "Every night the town clock stops at 8:17 and nobody remembers the hour before. An engineer is missing. The cat is suspicious.", "The clock is the Threadway's timing engine, stopped by hand each night to hold back a dangerous signal.", ["scene/ct_*", "music/ch4"]),
  e(5, "rooms", "The Rooms That Remember", "Haunted Hotel", [0.5, 0.36, "The Bellwether"], "A hotel full of polite echoes, unfinished letters and one very organised receptionist holds the truth about the silence.", "Reveals the Quiet Tide: a protection built after nineteen boats were lost to a false message, which never learned to stop.", ["scene/ht_*", "music/ch5"]),
  e(6, "orbit", "The Silent Orbit", "Space Mission", [0.58, 0.16, "Relay Six"], "A relay station has been circling above the clouds for forty years, asking the same question. One of them flies the capsule; the other is the only voice from the ground.", "The false signal passed through Relay Six. Its log knows when, but not who.", ["scene/orbit_*", "music/ch6"]),
  e(7, "giants", "Giants in Our House", "Tiny Trouble", [0.66, 0.3, "Inventor's Cottage"], "An inventor's miniature repair cabin works rather too well, and a kitchen becomes a mountain range with a cat in it.", "Eskil Arne's workshop, seen from the height of a teaspoon. The blueprints of Tuntun are here, and there were two birds.", ["scene/tiny_*", "music/ch7"]),
  e(8, "express", "The Impossible Express", "Crazy Train", [0.74, 0.42, "The Moving Station"], "A train with no driver visits stations that were never built. One runs the engine; the other runs along the roof.", "The Threadway's courier line. It has been trying to deliver one parcel since the night of the nineteen boats.", ["scene/train_*", "music/ch8"]),
  e(9, "blue", "Below the Blue", "Ocean Rescue", [0.84, 0.54, "Station Nine"], "An underwater town is running out of quiet. One dives; one holds the air, the light and the way home.", "The nineteen boats rest here. Not everyone aboard was lost, and their grandchildren have questions.", ["scene/deep_*", "music/ch9"]),
  e(10, "alchemist", "The Alchemist's Kitchen", "Potion Partners", [0.9, 0.34, "Wick Hollow"], "Two halves of one spellbook, one cauldron, and a village that has started floating.", "The first attempt to teach the Quiet Tide feeling was made in this cauldron. It worked on the furniture.", ["scene/alch_*", "music/ch10"]),
  e(11, "relocation", "The Great Relocation", "Moving Day", [0.8, 0.2, "Hinge Street"], "An entire street has to be moved before the tide comes, including the piano, the aunt and the bees.", "The station is a house. Someone still lives in it, and she remembers Marguerite's laugh.", ["scene/move_*", "music/ch11"]),
  e(12, "road", "The Road That Remembers", "Mystery Road Trip", [0.68, 0.62, "Milestone Forty"], "One drives, one reads the map, and the road keeps changing its mind to avoid a particular place.", "The road leads around the site of the first Threadway argument. Eskil and Marguerite did not part as friends.", ["scene/road_*", "music/ch12"]),
  e(13, "dawn", "Rise Before Dawn", "Crazy Bakery", [0.56, 0.72, "The Early Oven"], "A bakery that must finish by sunrise in a town where the sun has become unreliable.", "Bread was the network's oldest message: still warm means still here.", ["scene/bake_*", "music/ch13"]),
  e(14, "labyrinth", "The Green Labyrinth", "Jungle Treasure Hunt", [0.46, 0.86, "The Overgrowth"], "A station swallowed by jungle, guarded by statues that only move when nobody is describing them.", "Holds the original voice recordings: every keeper's hello, and one that does not belong.", ["scene/jungle_*", "music/ch14"]),
  e(15, "sanctuary", "The Little Sanctuary", "Pet Chaos", [0.72, 0.84, "Mossgate"], "Forty animals, two volunteers, one inspection. The otters have unionised.", "Animals never lost the signal. The second bird has been hiding here, among the owls.", ["scene/pets_*", "music/ch15"]),
  e(16, "storm-home", "A Home Against the Storm", "Build Our Castle", [0.86, 0.76, "The Last Beach"], "Build something that will stand, for people who have stopped believing anything will.", "The Quiet Tide arrives in person. It is not angry. It is frightened, and very large.", ["scene/build_*", "music/ch16"]),
  e(17, "wild", "The Quiet Wild", "Wildlife Photographer", [0.94, 0.66, "The White Reach"], "At the edge of the map, one tracks and one waits, for a creature that only appears to people who have stopped talking.", "Learning when silence is a gift. The Tide has to be shown the difference, and first they have to learn it.", ["scene/wild_*", "music/ch17"]),
  e(18, "last-city", "The Last City", "Two Minds, One Empire", [0.5, 0.56, "Lumen"], "The heart of the Threadway is a city with two thrones and no ruler. Every choice they have made together comes back to be answered.", "All eighteen stations speak at once. The players must decide what the network should refuse to carry, and who gets to decide.", ["scene/city_*", "music/ch18"]),
];
