import type { ChapterDef } from "@tuntun/engine";
import { say, scene, sfx, stage, use } from "../helpers";

const tables = [[-5.4, -1.2], [-1.9, 1.7], [1.9, -1.2], [5.4, 1.7]];
const guests = ["orsolo", "pell", "wren", "bastian", "ilka", "sailor", "baker"];
const chefProps = [use("pantry", "pantry", -4.2, -2.8, "The pantry"), use("board", "board", -1.2, -0.4, "The chopping board"), use("stove", "stove", 2.6, -3, "The stove")];
const kitchen = { A: "pt_kitchen", B: "pt_dining" };
const start: { A: [number, number]; B: [number, number] } = { A: [0, 1.6], B: [0, 3.6] };
const service = {
  objective: { A: "Cook what your partner calls out. You have the pans; you do not have the orders or the recipes.", B: "Take orders, read the recipe book aloud, and carry the right plate to the right table." },
  hints: {
    A: ["Ask three things: what goes in, which station, and when to take it off.", "Watch the pan: quiet, steaming, bubbling, golden, smoking. Smoking is too late.", "You can have three things cooking at once. Say out loud which is which."],
    B: ["Greet guests quickly; it buys patience.", "Open the recipe book, and read the ingredients, the station and the cue.", "Mind the small print: “no onion”, “extra lemon”. The chef has to know before it goes in."],
  },
};

export const chapter03: ChapterDef = {
  number: 3, id: "lantern", title: "The Last Lantern",
  roles: {
    A: { name: "The Chef", blurb: "In the kitchen, on fire in the good way.", duties: ["Judges ingredients", "Cooks by eye, ear and smell", "Keeps the pass moving"] },
    B: { name: "The Manager", blurb: "Out front, smiling through it.", duties: ["Takes orders and serves", "Owns the recipe book and the purse", "Keeps guests happy"] },
  },
  scenes: { pt_market: { w: 24, d: 14, name: "Pell Harbour Market" }, pt_dining: { w: 18, d: 12, name: "The Last Lantern" }, pt_kitchen: { w: 12, d: 9, name: "The Kitchen" }, pt_cellar: { w: 11, d: 9, name: "The Cellar" } },
  achievements: [{ id: "full-house", when: "complete" }, { id: "steady-hands", when: "noMistakes" }, { id: "harbour-keepsakes", when: "allKeepsakes" }],
  beats: [
    scene({
      id: "c3-arrive", scene: "pt_market", mood: "explore", title: "Pell Harbour",
      lines: [
        say("narrator", "Pell Harbour was painted by people who could not agree on a colour and decided to use all of them. The storm has been through it like a dog through washing."),
        say("orsolo", "Boats are matchwood. Bakery's got no roof. The Lantern's been shut since old Marguerite passed. People are eating biscuits, standing up. In the dark."),
        say("B", "There was a restaurant?"),
        say("orsolo", "There was THE restaurant. You didn't go there because you were hungry. You went there because it was Tuesday."),
        say("wren", "…There's a bird on your head.", { face: "shy" }),
        say("tuntun", "Tun!", { tt: "proud", fx: [sfx("tuntun")] }),
        say("A", "How hard can it be? Running a restaurant. For one night."),
        say("B", "Have you ever cooked for more than two people?"),
        say("A", "I have cooked for two people *badly*. It's the same thing with bigger numbers.", { face: "happy" }),
        say("orsolo", "Key's under the pot. Everyone knows. That's why nobody steals anything."),
      ],
    }),
    stage({
      id: "market", mechanic: "market", title: "Market Morning", mood: "explore", tuntun: "A",
      cfg: { list: { fish: 2, leek: 1, pumpkin: 2, onion: 1, bread: 2, butter: 1 }, stalls: [{ ing: "fish", at: [-8, -2.6] }, { ing: "leek", at: [-4.8, -3.6] }, { ing: "pumpkin", at: [-1.6, -3.6] }, { ing: "onion", at: [1.6, -3.6] }, { ing: "bread", at: [4.8, -3.6] }, { ing: "butter", at: [8, -2.6] }] },
      scene: { A: "pt_market", B: "pt_market" }, start: { A: [-1.5, 2.5], B: [1.5, 2.5] },
      objective: { A: "You know good food when you see it. You have no idea what it costs. Point at the good ones.", B: "You have the list and the purse. You cannot tell a fresh fish from a haunted one. Trust your partner." },
      checkpoint: { title: "Fill the larder", A: "Choose good ingredients", B: "Pay for them without going broke", joint: "Everything on the list, and nothing that moves" },
      props: { A: [], B: [] },
      hints: {
        A: ["Stand at a stall and read each item's notes to your partner.", "Tired is fine. It is going in a pot. Bad is not fine.", "Ask the price before you both commit. A slightly tired one may be much cheaper."],
        B: ["Walk with your partner; you both need to be at the stall.", "Say what the list needs, then the prices from left to right.", "Bought something awful? Take it back to the same stall."],
      },
      keepsake: { id: "k-spoon", finder: "A", answer: "fountain", clue: "Written on the back of the shopping list: “M. — dropped the good spoon where the pigeons bathe.”", spots: [{ id: "fountain", x: 0, z: 0.4, kind: "fountain", label: "The dry fountain" }, { id: "cart", x: -9, z: 3.4, kind: "cart", label: "An overturned cart", junk: "One shoe. Not a pair. Never a pair." }, { id: "planter", x: 9, z: 3.2, kind: "planter", label: "A big planter", junk: "Someone has planted a fork. It isn't growing." }] },
    }),
    stage({
      id: "shift1", mechanic: "service", title: "Opening Night", mood: "funny", tuntun: "A", cfg: { menu: ["toast", "lantern", "broth"], goal: 4, guests, tables, busy: 2 },
      scene: kitchen, start, objective: service.objective, hints: service.hints,
      checkpoint: { title: "Survive opening night", A: "Cook and plate the orders", B: "Greet, serve and get paid", joint: "Enough happy guests to call it a restaurant" },
      props: { A: chefProps, B: [use("pass", "pass", 0, -4.6, "The pass and the recipe book")] },
    }),
    scene({
      id: "c3-goat", scene: "pt_dining", mood: "funny", title: "A new guest",
      lines: [
        say("pell", "I taught half this town to read, dears, and I have never seen a room so pleased with itself. Well done."),
        say("B", "We did it. We actually — is it cold in here? Did somebody leave the door —"),
        say("goat", "Mehhh.", { fx: [sfx("goat")] }),
        say("A", "{B}. Why is there a goat."),
        say("B", "I don't KNOW why there's a goat.", { face: "surprised" }),
        say("pell", "Ah. That will be Admiral. He used to have a table."),
        say("goat", "(It eats the reservations book. All of it. Slowly.)", { fx: [sfx("munch")] }),
      ],
    }),
    stage({
      id: "goat", mechanic: "goat", title: "The Admiral", mood: "funny", tuntun: "A",
      cfg: { start: [3, -2], door: [8, 3.6], room: { w: 18, d: 12 } },
      scene: { A: "pt_dining", B: "pt_dining" }, start: { A: [-4, 3.5], B: [-6, 3.5] },
      objective: { A: "Corner the goat between you. Come at it from different sides.", B: "Corner the goat between you. Come at it from different sides." },
      checkpoint: { title: "Escort the Admiral out", A: "Cut it off on one side", B: "Cut it off on the other", joint: "One holds the door and keeps low; the other shoos" },
      props: { A: [{ id: "door", kind: "bigdoor", x: 8, z: 3.6, label: "Hold the door open", act: { type: "hold", on: true } }], B: [{ id: "door", kind: "bigdoor", x: 8, z: 3.6, label: "Hold the door open", act: { type: "hold", on: true } }] },
      hints: {
        A: ["It runs directly away from whoever is closest. Use that.", "Get on opposite sides and close in slowly at the same time.", "Whoever is nearer the door should hold it. The other walks around behind the goat."],
        B: ["Do not chase it. Decide who takes which side.", "Corners help. Push it towards a wall, then both step in.", "A person holding the door does not frighten it. Everyone else does."],
      },
    }),
    scene({
      id: "c3-between", scene: "pt_dining", mood: "emotional", title: "After closing",
      lines: [
        say("ilka", "You two are doing it wrong, you know. Marguerite never had one person in the kitchen for a whole week. She said you get to thinking the food is about you."),
        say("A", "You knew her?"),
        say("ilka", "I kept the light at Aster Bay, once. I'd row over on Sundays. She'd shout at me through that hatch, I'd shout back. Best conversations of my life."),
        say("bastian", "There's a tune she used to bang out on the pots. Two notes. I've been trying to write the rest of it for nine years."),
        say("tuntun", "…tun?", { tt: "curious", fx: [sfx("tuntun")] }),
        say("B", "So tomorrow we swap. I cook."),
        say("A", "You put salt in tea."),
        say("B", "ONCE.", { face: "surprised" }),
      ],
      choice: { id: "ch3.upgrade", prompt: "There is enough in the till for one improvement. Which?", options: [{ id: "stove", label: "A better stove — food holds its perfect moment for longer" }, { id: "bell", label: "Soft chairs — guests wait more patiently" }, { id: "lanterns", label: "New lanterns — happy guests tip better" }] },
    }),
    stage({
      id: "shift2", mechanic: "service", title: "The Other Side of the Hatch", mood: "funny", tuntun: "B", swap: true, cfg: { menu: ["toast", "omelette", "pie", "broth", "bun"], goal: 5, guests, tables, busy: 3, specials: true, impossible: true },
      scene: kitchen, start, objective: service.objective, hints: service.hints,
      checkpoint: { title: "Swap roles and do it again", A: "Learn to cook by voice", B: "Learn to serve by listening", joint: "A full second service, special requests included" },
      props: { A: chefProps, B: [use("pass", "pass", 0, -4.6, "The pass and the recipe book")] },
      keepsake: { id: "k-menu", finder: "B", answer: "piano", clue: "Pinned inside the pantry door: “First ever menu! Bastian is NOT to have it. (Hid it in his piano.)”", spots: [{ id: "piano", x: -7.4, z: -3.6, kind: "piano", label: "The old piano" }, { id: "clock", x: 7.6, z: -3.8, kind: "grandclock", label: "The tall clock", junk: "A very small ladder. For a very small burglar?" }, { id: "barrel", x: -7.4, z: 3.6, kind: "barrel", label: "The umbrella barrel", junk: "Eleven umbrellas. All broken. All loved." }] },
    }),
    scene({
      id: "c3-cellar", scene: "pt_cellar", mood: "mystery", title: "Under the flour",
      lines: [
        say("narrator", "It is Wren who finds the cellar, by the simple method of falling into it."),
        say("wren", "I'm okay! There's a picture of your bird down here!"),
        say("A", "There's a WHAT?", { face: "surprised" }),
        say("narrator", "Behind the flour sacks, in a frame: a woman in an apron, laughing at whoever holds the camera. On her shoulder, new and shining and without its dent, sits Tuntun."),
        say("tuntun", "…", { tt: "sad" }),
        say("B", "“M. and the bird. Third station. E. took this and got flour on the lens.” {A}… she wasn't just a cook."),
        say("A", "There's a recipe in the back of the frame. Half a recipe. It's been torn down the middle —"),
        say("B", "And there's the other half behind the *other* frame. Of course it is."),
      ],
      journal: ["marguerite"],
    }),
    stage({
      id: "torn", mechanic: "torn", title: "The Torn Recipe", mood: "puzzle", tuntun: "A",
      cfg: { word: "LISTEN", pairs: [{ left: "Let the milk warm slowly until", right: "it shivers but does not speak." }, { left: "If the onions begin to argue,", right: "lower the flame and wait them out." }, { left: "Stir towards the window, never", right: "towards the door; luck is like that." }, { left: "Two spoons must taste it, because one", right: "will always tell you it is fine." }, { left: "Each bowl is filled to the line", right: "where the glaze has a thumbprint." }, { left: "Nobody eats until the bell has", right: "rung low, then high." }] },
      scene: { A: "pt_cellar", B: "pt_cellar" }, start: { A: [-1.4, 1.8], B: [1.4, 1.8] },
      objective: { A: "You have the left half of the page. Read it out, and find where each line goes.", B: "You have the right half, in no order at all. Listen for the line that wants finishing." },
      checkpoint: { title: "Mend the recipe", A: "Read the beginnings", B: "Find the endings", joint: "Join every line, then find what the page is really saying" },
      props: { A: [use("half", "tornpage", -1.2, 0, "The left half")], B: [use("half", "tornpage", 1.2, 0, "The right half")] },
      hints: {
        A: ["Read a whole beginning aloud and let your partner answer it.", "You both choose a line; when both have chosen, the page tries to join.", "When it is whole, look at how each of your lines begins."],
        B: ["Read all six endings to yourself first.", "“Because one…” one what? Listen to the grammar.", "Your partner has the big first letters. Ask for them."],
      },
    }),
    scene({
      id: "c3-before", scene: "pt_dining", mood: "explore", title: "Every table",
      lines: [
        say("orsolo", "I may have mentioned a dinner. To a couple of people."),
        say("B", "How many is a couple?"),
        say("orsolo", "…All of them."),
        say("A", "Then we cook the lot. And last of all, we cook hers.", { face: "happy" }),
        say("wren", "Can I ring the bell?"),
        say("B", "You're the only one we'd trust with it."),
      ],
      choice: { id: "ch3.name", prompt: "Wren has a brush and a pot of paint. What goes on the sign?", options: [{ id: "last", label: "The Last Lantern — keep her name for it" }, { id: "first", label: "The First Lantern — because it is not the last any more" }] },
    }),
    stage({
      id: "feast", mechanic: "service", title: "The Community Dinner", mood: "funny", tuntun: "A", cfg: { menu: ["lantern", "prawns", "dumplings", "stew", "pie", "bun"], goal: 7, guests, tables, busy: 4, specials: true },
      scene: kitchen, start, objective: service.objective, hints: service.hints,
      checkpoint: { title: "Feed the whole town", A: "Keep every station working", B: "Keep every table smiling", joint: "The biggest service Pell Harbour has ever seen" },
      props: { A: chefProps, B: [use("pass", "pass", 0, -4.6, "The pass and the recipe book")] },
    }),
    stage({
      id: "song", mechanic: "twotone", title: "Two-Tone Supper", mood: "emotional", tuntun: "A",
      scene: { A: "pt_kitchen", B: "pt_kitchen" }, start: { A: [-1.6, 0.8], B: [1.6, 0.8] },
      objective: { A: "You have the low pot, and every other note. Work out the song between you.", B: "You have the high pot, and every other note. Work out the song between you." },
      checkpoint: { title: "Finish Marguerite's dish", A: "Sound the low pot", B: "Sound the high pot", joint: "Play the whole recipe through" },
      props: { A: [use("pot", "bigpot", -1.6, -0.6, "The low pot")], B: [use("pot", "bigpot", 1.6, -0.6, "The high pot")] },
      hints: {
        A: ["Each of you can see every other note of the *same* song.", "Low notes are yours to tap, even when only your partner can see them.", "Read it out like this: low, then ask, then high…"],
        B: ["Each of you can see every other note of the *same* song.", "High notes are yours to tap, even when only your partner can see them.", "Go four at a time. The song remembers every fourth note."],
      },
    }),
    scene({
      id: "c3-finale", scene: "pt_dining", mood: "emotional", title: "Low, then high", journal: ["third-station", "ch3-summary"],
      lines: [
        say("narrator", "The bell rings: low, then high. A whole town picks up its spoons."),
        say("tuntun", "tun — TUN. tun — TUN!", { tt: "happy", fx: [sfx("tuntun")] }),
        say("bastian", "That's it. That's the REST of it. It was never a tune. It was a call and an answer."),
        say("ilka", "It's how we signed off, on the old network. One station low. The next one high. It meant: *I heard you.*"),
        say("narrator", "On the wall, a row of copper pans begins to hum. On the map, a third mark turns gold.", { cue: "map", mood: "victory" }),
        say("pell", "They'll come here now. When it's Tuesday. You know that? You've given them somewhere to come."),
        say("A", "Somebody else is going to have to do the washing-up.", { face: "happy" }),
        say("narrator", "Nobody notices, at first, that the clock over the square has stopped.", { mood: "mystery", fx: [sfx("clock-stop")] }),
        say("B", "Eight seventeen."),
        say("ilka", "…Not again. Oh, not *again*.", { face: "worried" }),
      ],
    }),
  ],
};
