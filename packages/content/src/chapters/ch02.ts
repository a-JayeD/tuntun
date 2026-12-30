import type { ChapterDef } from "@tuntun/engine";
import { door, say, scene, sfx, stage, use } from "../helpers";

export const chapter02: ChapterDef = {
  number: 2, id: "island", title: "The Island That Breathes",
  roles: {
    A: { name: "The Scout", blurb: "Out there, with the crabs.", duties: ["Explores the beach, the forest and the cave", "Finds food, water and materials", "Sees how things look and which way the wind leans"] },
    B: { name: "The Camp Keeper", blurb: "At the fire, with the field guide.", duties: ["Knows what is safe and what is a mistake", "Builds, repairs and rations", "Reads the maps and the weather"] },
  },
  scenes: {
    isl_beach: { w: 30, d: 18, name: "The Wreck Beach" }, isl_forest: { w: 28, d: 20, name: "The Breathing Forest" }, isl_camp: { w: 20, d: 15, name: "Camp" }, isl_ravine: { w: 28, d: 10, name: "The Ravine" },
    isl_mouth: { w: 14, d: 10, name: "The Cave Mouth" }, isl_cave: { w: 60, d: 60, name: "The Painted Cave" }, isl_summit: { w: 18, d: 14, name: "The Summit" },
  },
  achievements: [{ id: "rescued", when: "complete" }, { id: "steady-hands", when: "noMistakes" }, { id: "island-keepsakes", when: "allKeepsakes" }],
  beats: [
    scene({
      id: "c2-wreck", scene: "isl_beach", mood: "danger", title: "Eleven minutes of sailing",
      lines: [
        say("narrator", "They sail for eleven minutes. It is, for eleven minutes, a wonderful trip."),
        say("A", "I thought you said you could steer.", { fx: [sfx("wave")] }),
        say("B", "I said I had steered. Once. A swan. At a fair."),
        say("narrator", "The boat is now mostly on the beach, and partly in a tree. Tuntun is being shaken gently until the water stops coming out.", { mood: "explore" }),
        say("tuntun", "blub. …tun.", { tt: "sad", fx: [sfx("tuntun")] }),
        say("A", "All right. No boat. Radio's soaked. One bag. What have we got?"),
        say("B", "A field guide. “Edible Plants of the Outer Isles.” Somebody has written NO next to about half of it."),
        say("narrator", "Behind them, the forest sighs. Every tree leans in, very slightly. Then every tree leans back."),
        say("A", "…Did that —", { face: "worried", mood: "mystery" }),
        say("B", "It did.", { face: "worried" }),
        say("A", "I'll go and look for food. You make this look like somewhere we live."),
      ],
    }),
    stage({
      id: "camp", mechanic: "camp", title: "Washed Ashore", mood: "explore", tuntun: "A",
      cfg: {
        camp: "isl_camp", stash: [3.4, 1.4],
        wild: [
          { kind: "berry", scene: "isl_forest", at: [-9, -5] }, { kind: "berry", scene: "isl_forest", at: [-3, 5.5] }, { kind: "berry", scene: "isl_forest", at: [6, -6.5] },
          { kind: "mushroom", scene: "isl_forest", at: [-6, 1.5] }, { kind: "mushroom", scene: "isl_forest", at: [1.5, -4] }, { kind: "mushroom", scene: "isl_forest", at: [8.5, 4.5] },
          { kind: "spring", scene: "isl_forest", at: [-11, 2.5] }, { kind: "spring", scene: "isl_forest", at: [3.5, 7] }, { kind: "spring", scene: "isl_beach", at: [10.5, -5.5] },
        ],
        plain: [
          { item: "wood", scene: "isl_beach", at: [-6, 2.5], left: 3 }, { item: "wood", scene: "isl_beach", at: [2.5, 4.5], left: 3 }, { item: "wood", scene: "isl_forest", at: [10.5, -2], left: 3 },
          { item: "vine", scene: "isl_forest", at: [-0.5, 1.5], left: 3 }, { item: "leaf", scene: "isl_forest", at: [-7.5, 7], left: 3 }, { item: "leaf", scene: "isl_forest", at: [5, 1.5], left: 3 },
          { item: "coconut", scene: "isl_beach", at: [-9, -4.5], left: 2 }, { item: "flint", scene: "isl_beach", at: [6.5, -5], left: 2 },
        ],
        fish: { scene: "isl_beach", at: [8.5, 5] }, burrows: { scene: "isl_beach", at: [[-2.5, -3.5], [4, -1], [11.5, 1.5]] },
      },
      scene: { A: "isl_camp", B: "isl_camp" }, start: { A: [1, 3.5], B: [-1.5, 3] },
      objective: { A: "Gather what the camp needs. Describe anything you find before you touch it — some of it bites back.", B: "Make fire, a water still and a shelter. Your field guide knows what is safe; your partner knows what it looks like." },
      checkpoint: { title: "Survive the first night", A: "Bring supplies back to the stash, and eat", B: "Build the fire, the still and the shelter, and eat", joint: "Fire lit, water dripping, roof up, both of you fed" },
      props: {
        A: [
          { id: "stash", kind: "stash", x: 3.4, z: 1.4, label: "Put supplies in the stash", act: { type: "drop" }, look: { scene: "isl_camp" } },
          { id: "eatA", kind: "campfire", x: 0, z: 0.4, label: "Eat by the fire", act: { type: "eat" }, look: { scene: "isl_camp" } },
          door("to-beach", 9.2, 2, "To the beach", "isl_beach", -13, 0, { look: { scene: "isl_camp" } }), door("to-forest", -9.2, 0, "Into the forest", "isl_forest", 12.2, 0, { look: { scene: "isl_camp" } }),
          door("beach-back", -14, 0, "Back to camp", "isl_camp", 8, 2, { look: { scene: "isl_beach" } }), door("forest-back", 13.2, 0, "Back to camp", "isl_camp", -8, 0, { look: { scene: "isl_forest" } }),
        ],
        B: [use("guide", "guidebook", -3.6, 1.6, "Field guide and workbench"), use("frame", "shelterframe", -1.4, -3.8, "The shelter"), { id: "eatB", kind: "campfire", x: 0, z: 0.4, label: "Eat by the fire", act: { type: "eat" } }],
      },
      hints: {
        A: ["Walk to the edges of a place to go somewhere new. You can carry four things.", "Before picking berries, mushrooms or filling the flask, describe the colour, the leaves and the marks.", "Look at the palms: whichever way they lean is the way your partner needs to brace the shelter."],
        B: ["Fire first: three wood and a flint. Everything else is easier warm.", "Your guide lists what each look means. Ask what your partner sees before they touch it.", "For the shelter: one pole towards the wind's landmark, one at the next, and one three along."],
      },
      keepsake: { id: "k-shell", finder: "B", answer: "log", clue: "Carved on a palm in the forest: “Left our lunch and our best shell inside the log that whistles.”", spots: [{ id: "log", x: 6.8, z: 4.2, kind: "log", label: "A hollow log. It whistles" }, { id: "barrel", x: -7, z: 4.4, kind: "barrel", label: "A washed-up barrel", junk: "Pickles. Sentient, possibly." }, { id: "rock", x: 6.4, z: -4.4, kind: "rock", label: "A round, smug rock", junk: "It is a rock. It was always going to be a rock." }] },
    }),
    scene({
      id: "c2-night", scene: "isl_camp", mood: "emotional", title: "By the fire", journal: ["island-breathes"],
      lines: [
        say("narrator", "The fire settles. Above the camp there are more stars than seems strictly necessary."),
        say("A", "It's when we move. Have you noticed? The trees. I walk, and they lean. You walk, and they lean back."),
        say("B", "Like it's keeping track of us."),
        say("A", "Like it's keeping us *company*."),
        say("tuntun", "…zzztun.", { tt: "sleepy", fx: [sfx("tuntun-sleepy")] }),
        say("B", "It's asleep on your bag.", { face: "happy" }),
        say("A", "It's asleep on my HAND. I haven't been able to move for an hour."),
        say("B", "There are old posts in the ground, past the ravine. Bolted, not tied. Somebody built something up there."),
        say("A", "Somebody with a radio?"),
        say("B", "Somebody with a *station*."),
      ],
      choice: { id: "ch2.watch", prompt: "Somebody should stay awake. How do you split the night?", options: [{ id: "shifts", label: "Take turns, and wake each other honestly" }, { id: "both", label: "Both stay up and talk until it gets light" }] },
    }),
    stage({
      id: "ravine", mechanic: "ravine", title: "One Rope", mood: "danger", tuntun: "B",
      scene: { A: "isl_ravine", B: "isl_ravine" }, start: { A: [-9.4, 1], B: [-11, 2] },
      objective: { A: "You cross first; then you hold the rope. Crossing: you can see bad planks, but not the wind.", B: "You hold first; then you cross. Holding: you can see the gusts coming, but not the planks." },
      checkpoint: { title: "Cross the ravine", A: "Get across, then bring your partner over", B: "Hold the rope, then trust it", joint: "Both of you on the far side" },
      props: { A: [use("bridge", "ropepost", -8.6, 0, "The rope bridge")], B: [use("bridge", "ropepost", -8.6, 0, "The rope bridge")] },
      hints: {
        A: ["Before you step, look at the next few planks and say which numbers are rotten.", "Hold on when your partner calls wind. Let go before you step.", "When you are the anchor: keep the rope firm, and shout three seconds before each gust."],
        B: ["Lay boards over the planks your partner calls out. You only have a few.", "Every step slackens the rope. Keep winding it back to firm.", "When a gust icon appears, say “hold on!”. If they fall, haul."],
      },
    }),
    stage({
      id: "cave", mechanic: "cave", title: "The Painted Cave", mood: "mystery", tuntun: "A", swap: true,
      scene: { A: "isl_cave", B: "isl_mouth" }, start: { A: [0, 0], B: [0, 2.4] },
      objective: { A: "Your turn in the dark. Say what is painted on the walls, find three radio parts, and come back.", B: "You have the old map, with the pools and gates — but not your partner. Work out where they are." },
      checkpoint: { title: "Recover the radio parts", A: "Carry out the coil, the battery and the antenna rod", B: "Open the right gates from outside", joint: "Three parts, one partner, back in daylight" },
      props: { A: [], B: [use("map", "stonemap", -2.4, 0.4, "The cave map"), use("levers", "gatelevers", 3, -0.6, "The gate levers")] },
      hints: {
        A: ["The paintings are landmarks. Say each one the moment you see it.", "You cannot see the deep pools. Your partner can. Ask before every new turn.", "If you reach a carved gate, say which carving it has."],
        B: ["Find the painting your partner names, and put a finger on it.", "Smudged squares are missing, not blocked. Ask what your partner sees there.", "Only one gate can be open at a time."],
      },
      keepsake: { id: "k-handprint", finder: "B", answer: "hand", clue: "Deep in the cave, painted small: two hands, one large, one little, and an arrow pointing out into the light, to where the ferns are.", spots: [{ id: "hand", x: 5.2, z: 2.8, kind: "ferns", label: "A patch of ferns" }, { id: "pot", x: -5.4, z: 2, kind: "pot", label: "A cracked pot", junk: "One spider. It has a little moustache pattern. You apologise and leave." }, { id: "stump", x: 0.6, z: -3, kind: "stump", label: "A mossy stump", junk: "A second, smaller stump." }] },
    }),
    stage({
      id: "radio", mechanic: "radio", title: "Six Wires, One Manual", mood: "puzzle", tuntun: "A",
      scene: { A: "isl_camp", B: "isl_camp" }, start: { A: [1, 2.6], B: [-2, 2.6] },
      objective: { A: "The radio is open in front of you. Describe the wires; your partner has the instructions.", B: "You have the manual and the power dial. Your partner has the radio and the needle." },
      checkpoint: { title: "Repair the radio", A: "Connect three wires to three terminals", B: "Set the voltage and switch on", joint: "Right wires, right voltage, no eyebrows lost" },
      props: { A: [use("radio", "radio", 1.6, 1.2, "The broken radio")], B: [use("manual", "guidebook", -3.6, 1.6, "The manual and power dial")] },
      hints: {
        A: ["Read the wires from left to right: colour, striped or plain, thick or thin.", "Tell your partner where the needle points. You want it dead centre.", "Repeat instructions back before you connect anything."],
        B: ["Work through one terminal at a time. The first line only counts if its “if” is true.", "“First” means leftmost.", "Move the dial and ask which way the needle went."],
      },
    }),
    scene({
      id: "c2-storm", scene: "isl_camp", mood: "danger", title: "The weather has noticed",
      lines: [
        say("narrator", "The radio crackles. Under the crackle, very far away, there is a voice reading out the names of boats."),
        say("B", "It works. It WORKS. They're forty miles out, they can't hear us from down here —", { face: "surprised" }),
        say("A", "Then we go up.", { fx: [sfx("thunder")] }),
        say("narrator", "Along the horizon a wall of cloud stands up, puts its hat on, and starts walking towards them."),
        say("A", "There's a mast on the summit. If we can point it at them and give it enough power —"),
        say("B", "In a lightning storm. A big metal pole. On top of a mountain.", { face: "worried" }),
        say("A", "When you say it like that it sounds like a plan."),
        say("tuntun", "Tun tun tun TUN.", { tt: "scared", fx: [sfx("tuntun")] }),
      ],
    }),
    stage({
      id: "tower", mechanic: "tower", title: "The Signal Tower", mood: "danger", tuntun: "B",
      scene: { A: "isl_summit", B: "isl_summit" }, start: { A: [-3, 2.4], B: [3, 2.4] },
      objective: { A: "Turn the antenna. You can hear whether the *power* is right, and see the lightning coming.", B: "Tune the power. You can see whether the *antenna* is right, and you have the breaker." },
      checkpoint: { title: "Call for rescue", A: "Swing the antenna onto the boat", B: "Match the power to the storm", joint: "Hold the signal steady, together" },
      props: { A: [use("antenna", "antenna", -4, -1.6, "The antenna crank")], B: [use("generator", "generator", 4, -1.4, "The generator")] },
      hints: {
        A: ["Your readings are about your partner's dial, and theirs are about yours. Talk constantly.", "“A bit less power” is more useful than “it sounds bad”.", "When you see the sky charge, shout “breaker!”"],
        B: ["Tell your partner: left, right, a little, a lot.", "When they shout, cut the breaker. Put it back on right after the strike.", "The storm nudges both dials. Losing the signal for a moment is normal."],
      },
    }),
    scene({
      id: "c2-rescue", scene: "isl_summit", mood: "victory", title: "The second light", journal: ["second-light", "ch2-summary"],
      lines: [
        say("narrator", "Out in the rain, a small light blinks twice. Then a horn, rude and wonderful."),
        say("A", "THEY HEARD US! We are the best at radio! We are the best at RADIO!", { face: "happy" }),
        say("B", "Shh — shh, wait. There's something else on the line."),
        say("narrator", "“— second light is not where you think it is —”", { mood: "mystery", fx: [sfx("radio")] }),
        say("A", "That wasn't the boat."),
        say("B", "That was a *recording*. Listen to the hiss. That's old. That's older than us."),
        say("tuntun", "tun… TUN…", { tt: "curious", fx: [sfx("tuntun")], cue: "map" }),
        say("narrator", "On the little map a second mark warms from grey to gold. It is not where it was printed. It has moved half an inch, towards the mainland, and stopped beside a drawing of a lantern."),
        say("narrator", "Behind them, for the last time, the whole island breathes in. And — gently, all at once — out.", { mood: "emotional", cue: "breathe" }),
        say("A", "I think it was saying goodbye."),
        say("B", "I think it was saying *finally*. It's been holding that mast up for years.", { face: "happy" }),
      ],
      choice: { id: "ch2.tell", prompt: "The boat's crew asks what you were doing out there.", options: [{ id: "truth", label: "“Fixing something that belongs to everybody.”" }, { id: "swan", label: "“There was a swan at a fair. It's a long story.”" }] },
    }),
  ],
};
