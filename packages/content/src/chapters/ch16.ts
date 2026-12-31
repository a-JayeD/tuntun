import type { ChapterDef } from "@tuntun/engine";
import { t } from "../bangla/store";
import { choose, hidden, lines, ours, part, say, scene, sfx, use } from "../helpers";

const PARTS = lines(["The roof", "ছাদ"], ["The north wall", "উত্তরের দেয়াল"], ["The gate", "ফটক"], ["The river wall", "নদীর দেয়াল"], ["The windows", "জানালা"]);
export const chapter16: ChapterDef = {
  number: 16, id: "storm-home", title: t("A Home Against the Storm", "ঝড়ের বিরুদ্ধে ঘর"),
  roles: {
    A: { name: t("The Lookout", "প্রহরী"), blurb: t("Reads plans, and clouds.", "নকশা পড়ে, মেঘও পড়ে।"), duties: lines(["Reads the old plans", "পুরোনো নকশা পড়ে"], ["Sees where the storm will hit", "ঝড় কোথায় আঘাত করবে দেখে"], ["Rings the bell for help", "সাহায্যের ঘণ্টা বাজায়"]) },
    B: { name: t("The Builder", "নির্মাতা"), blurb: t("Has three crews, one crane and no time.", "তিনটা দল আছে, একটা ক্রেন আছে, সময় নেই।"), duties: lines(["Finds and fits the pieces", "অংশ খুঁজে বসায়"], ["Knows what is still standing", "কী এখনো টিকে আছে, জানে"], ["Sends the crews", "দল পাঠায়"]) },
  },
  scenes: { sto_valley: { w: 28, d: 15, name: "The Valley" }, sto_wall: { w: 24, d: 14, name: "The Walls of the Last Shelter" }, sto_hall: { w: 22, d: 13, name: "The Great Hall" }, sto_vault: { w: 16, d: 10, name: "The Sealed Room" } },
  achievements: [{ id: "still-standing", when: "complete" }, { id: "steady-hands", when: "noMistakes" }, { id: "shelter-keepsakes", when: "allKeepsakes" }],
  beats: [
    scene({ id: "c16-arrive", scene: "sto_valley", mood: "danger", title: t("The worst sky anyone remembers", "এমন আকাশ কেউ দেখেনি"), lines: [
      say("narrator", "The raven would not come any further than the pass. From there they can see why."),
      ours("A", "That isn't a cloud. Clouds don't have *corners*.", "ওটা মেঘ না। মেঘের *কোনা* থাকে না।", { face: "worried" }),
      say("sefa", "Three days. Then it comes down this valley like a train. I'm Sefa. I used to be an engineer. Now I'm everybody's engineer."),
      say("hamid", "There's the Last Shelter, up there. My grandfather laid stone on it. Then people stopped believing in weather."),
      say("joss", "It's a *ruin*."), say("hamid", "It is a ruin with *very good foundations*."),
      say("tuntun", "TUN! Tun! Tun!", { tt: "proud", fx: [sfx("tuntun")] }),
      ours("B", "It's the biggest station we've ever seen. The whole castle. It was built so that everyone could get in.", "এত বড় স্টেশন আগে দেখিনি। পুরো দুর্গটাই। বানানো হয়েছিল, যেন সবাই ঢুকতে পারে।", { face: "surprised" }),
      ours("A", "Then let's get everyone in.", "তাহলে সবাইকেই ঢোকাই।"),
      say("narrator", "Eleven children are already on the roof of it. Nobody knows how. They won't say."),
    ] }),
    part({ id: "arch", is: "blueprint", title: ["Eleven Children and an Arch", "এগারোটা বাচ্চা আর একটা খিলান"], mood: "explore", tuntun: "A", at: "sto_wall", start: { A: [-5, 3], B: [4, 3] },
      A: ["Joss has the drawings for the great arch, but Joss is seventeen and very shy. Read them out for him.", "বিশাল খিলানের নকশা জসের কাছে, কিন্তু জসের বয়স সতেরো আর সে ভীষণ লাজুক। ওর হয়ে তুমি পড়ে শোনাও।"], B: ["You are on the crane. Find each stone, turn it, and swing it in. Try not to swing any children in.", "তুমি ক্রেনে। প্রতিটা পাথর খুঁজে, ঘুরিয়ে বসাও। খেয়াল রেখো, কোনো বাচ্চা যেন সাথে না ওঠে।"],
      done: [["Raise the arch", "খিলান তোলা"], ["Found the words for somebody shy", "একজন লাজুকের হয়ে কথা বলেছ"], ["Set stones like a grandmother sets a table", "যত্ন করে একটা একটা পাথর বসিয়েছ"], ["It rang like a bell when the last one went in", "শেষ পাথরটা বসতেই ঘণ্টার মতো বেজে উঠল"]],
      cfg: { say: { bad: t("Three stones come out again. A child is sitting on one of them, waving.", "তিনটা পাথর আবার বেরিয়ে এল। একটার উপর একটা বাচ্চা বসে হাত নাড়ছে।") } }, terms: { test: t("Take away the props", "ঠেকনা সরাও") }, props: { A: [use("plan", "chalkboard", -5, -0.4, t("Joss's drawings", "জসের নকশা"))], B: [use("crane", "crane", 4, -0.6, t("The crane", "ক্রেন"))] },
      keepsake: hidden("k-trowel", "B", "bucket", ["Hamid: “My grandfather's trowel is still up there. He never put it down. He put it *in* something.”", "হামিদ: “দাদার কর্নিকটা এখনো উপরেই আছে। কখনো নিচে রাখেননি। কিছু একটার *ভেতরে* রেখেছিলেন।”"], [["bucket", 9.6, 3, "mortar", ["A bucket of very old mortar", "খুব পুরোনো সিমেন্টের বালতি"]], ["bench", -9.8, 2.6, "crate", ["A tool crate", "যন্ত্রপাতির বাক্স"], ["Eleven sandwiches with one bite out of each.", "এগারোটা স্যান্ডউইচ, প্রতিটায় একটা করে কামড়।"]], ["cloth", 9.8, -3.4, "floursack", ["A folded sheet", "ভাঁজ করা একটা কাপড়"], ["A child. “Shhh,” it says. “I'm winning.”", "একটা বাচ্চা। বলল, “চুপ! আমি জিতছি।”"]]]) }),
    part({ id: "footing", is: "level", title: ["Very Good Foundations", "খুব ভালো ভিত্তি"], mood: "puzzle", tuntun: "B", at: "sto_wall", start: { A: [-3, 2.8], B: [3, 2.8] },
      A: ["Hamid puts your hand flat on the wall: feel it lean, feel it twist. You have the front left and back right wedges.", "হামিদ তোমার হাত দেয়ালে রাখলেন: হেলে থাকাটা টের পাও, মোচড়টাও। সামনের বাঁ আর পেছনের ডান গোঁজ তোমার।"], B: ["Sefa hands you the plumb line: you can see it tip, and how high it has to stand. You have the other two wedges.", "সেফা তোমাকে ওলন দড়ি দিলেন: সামনে-পেছনে কাত আর কত উঁচু হতে হবে, তুমি দেখতে পাও। বাকি দুটো গোঁজ তোমার।"],
      done: [["Set the tower true", "মিনার সোজা করা"], ["Learned to listen to stone", "পাথরের কথা শুনতে শিখেছ"], ["Learned to trust a piece of string", "একটা সুতোকে বিশ্বাস করতে শিখেছ"], ["Hamid said “hm”, which is the highest praise he has", "হামিদ বললেন “হুম”, ওনার কাছে এটাই সবচেয়ে বড় প্রশংসা"]],
      props: { A: [use("j1", "jack", -3.4, -0.2, t("The two stone wedges", "দুটো পাথরের গোঁজ"))], B: [use("j2", "jack", 3.4, -0.2, t("The two stone wedges", "দুটো পাথরের গোঁজ"))] } }),
    scene({ id: "c16-children", scene: "sto_hall", mood: "funny", title: t("How they got onto the roof", "ওরা ছাদে উঠল কীভাবে"), lines: [
      say("child", "There's a door behind the fireplace. And a door behind THAT. And then a room with a bird on it."),
      ours("A", "A bird on it?", "পাখি আঁকা?", { face: "surprised" }), say("child", "*Two* birds. It won't open. We tried shouting and we tried jam."),
      say("sefa", "Later. All of it, later. That wind has changed."),
      say("narrator", "Four hundred people are coming up the hill in the last of the light, with lamps, and goats, and a wedding cake that nobody was willing to leave.", { fx: [sfx("thunder")], mood: "danger" }),
      ours("B", "I've got three crews and five things that are going to break.", "আমার তিনটা দল, আর পাঁচটা জিনিস ভাঙতে চলেছে।"), ours("A", "Then I'll tell you which one breaks first.", "তাহলে কোনটা আগে ভাঙবে, সেটা আমি বলব।"),
    ] }),
    part({ id: "storm", is: "defend", title: ["What Do We Mend First?", "আগে কোনটা সারাব?"], mood: "danger", tuntun: "A", at: ["sto_wall", "sto_hall"], start: { A: [-1, 3], B: [0, 2.6] },
      A: ["You are on the wall, reading the storm. You can see where the next blow will fall, and how hard.", "তুমি দেয়ালের উপর, ঝড় পড়ছ। পরের আঘাত কোথায় আর কত জোরে আসবে, দেখতে পাচ্ছ।"], B: ["You are in the hall with the crews. You can see how strong every part still is. There are never enough hands.", "তুমি হলঘরে, দলগুলোর সাথে। কোন অংশ কতটা মজবুত আছে, দেখতে পাচ্ছ। হাত কখনোই যথেষ্ট না।"],
      done: [["Hold until morning", "সকাল পর্যন্ত টিকে থাকা"], ["Read the sky for four hundred people", "চারশো মানুষের হয়ে আকাশ পড়েছ"], ["Chose, and chose, and chose", "বারবার, বারবার সিদ্ধান্ত নিয়েছ"], ["The wedding went ahead", "বিয়েটা হয়েই গেছে"]],
      cfg: { parts: PARTS, say: { held: t("It hits. The whole castle hums like a drum, and stands. Quick, before the next one!", "আঘাত এল। পুরো দুর্গ ঢোলের মতো বেজে উঠল, আর দাঁড়িয়ে রইল। জলদি, পরেরটা আসার আগে!"), broken: t("Something gives way. Everyone runs, everyone is all right, and everyone helps to put it back. That gust is coming round again.", "কিছু একটা ভেঙে পড়ল। সবাই দৌড়াল, সবাই ভালো আছে, সবাই মিলে আবার বসাল। ওই ঝাপটা আবার আসছে।") } }, terms: { brace: t("Let it come", "আসতে দাও"), call: t("Send the villagers", "গ্রামের মানুষ পাঠাও"), mend: t("Send a crew", "দল পাঠাও") },
      props: { A: [use("watch", "lookout", -1, 0.2, t("The watch post", "পাহারার জায়গা"))], B: [use("plan", "mapstand", 0, -0.6, t("The plan of the Shelter", "আশ্রয়ের নকশা"))] } }),
    scene({ id: "c16-door", scene: "sto_vault", mood: "mystery", title: t("Behind the door behind the door", "দরজার পেছনের দরজার পেছনে"), lines: [
      say("narrator", "At four in the morning the thunder walks away over the hills. In the quiet, a door that would not open for jam opens for a small brass bird."),
      say("tuntun", "Tun. Tun.", { tt: "proud", fx: [sfx("stone-door")] }), ours("B", "It *knew* the way in.", "ও ভেতরে ঢোকার পথ *জানত*।"),
      ours("A", "Reels. A whole shelf. They've been cut up. Half have her writing on and half have his.", "ফিতা। পুরো একটা তাক। কেটে টুকরো টুকরো করা। অর্ধেকে M.-এর লেখা, অর্ধেকে E.-র।"), ours("B", "Then you take his, and I'll take hers.", "তাহলে তুমি E.-রগুলো নাও, আমি M.-এরগুলো নিই।"),
    ] }),
    part({ id: "truth", is: "timeline", title: ["The Night of the Boats", "নৌকার সেই রাত"], mood: "emotional", tuntun: "B", at: "sto_vault", start: { A: [-2.4, 2], B: [2.4, 2] },
      A: ["You have E.'s half of the night. Each piece only makes sense beside one of your partner's.", "সেই রাতের E.-র অর্ধেক তোমার কাছে। প্রতিটা টুকরোর মানে হয় শুধু সঙ্গীর একটার পাশে।"], B: ["You have M.'s half of the night. Read them to each other, and put the hours back in order.", "সেই রাতের M.-এর অর্ধেক তোমার কাছে। একজন আরেকজনকে পড়ে শোনাও, আর ঘণ্টাগুলো পরপর সাজাও।"],
      done: [["Put the night back in order", "রাতটাকে পরপর সাজানো"], ["Told his side", "E.-র দিকটা বলেছ"], ["Told her side", "M.-এর দিকটা বলেছ"], ["Heard that both of them were true", "শুনেছ, দুজনের কথাই সত্যি ছিল"]],
      cfg: {
        order: ["r1", "r2", "r3", "r4", "r5", "r6"],
        cards: [
          { id: "r1", owner: "A", title: t("“It's working!”", "“কাজ করছে!”"), text: t("“Before any of it, we were testing a new way to send. It was a clear evening. M. was dancing on the table.”", "“সবকিছুর আগে, আমরা পাঠানোর নতুন একটা উপায় পরীক্ষা করছিলাম। পরিষ্কার সন্ধ্যা। M. টেবিলের উপর নাচছিল।”") },
          { id: "r2", owner: "B", title: t("Something cracked", "কিছু একটা ফেটে গেল"), text: t("“The storm came up while we were still laughing. The test machine cracked. We thought nothing had got out.”", "“আমরা তখনো হাসছি, এর মধ্যে ঝড় উঠল। পরীক্ষার যন্ত্রটা ফেটে গেল। ভেবেছিলাম কিছু বাইরে যায়নি।”") },
          { id: "r3", owner: "A", title: t("Ships calling", "জাহাজের ডাক"), text: t("“An hour after the crack, a ship called for help, to the *south*. The rescue boats lit their lamps.”", "“ফাটার এক ঘণ্টা পর একটা জাহাজ সাহায্য চাইল, *দক্ষিণ* থেকে। উদ্ধারের নৌকাগুলো বাতি জ্বালাল।”") },
          { id: "r4", owner: "B", title: t("A voice in our voices", "আমাদের গলায় একটা কণ্ঠ"), text: t("“The boats were ready when the network spoke, by itself, sounding exactly like us: ‘Go *north*. It is safe.’”", "“নৌকা তৈরি, এমন সময় নেটওয়ার্ক নিজে নিজে কথা বলে উঠল, একদম আমাদের গলায়: ‘*উত্তরে* যাও। ওদিকটা নিরাপদ।’”") },
          { id: "r5", owner: "A", title: t("They believed us", "ওরা আমাদের বিশ্বাস করেছিল"), text: t("“So they went north. All of them. Because it was our voices, and we had never been wrong.”", "“তাই ওরা উত্তরে গেল। সবাই। কারণ গলাটা আমাদের, আর আমরা কখনো ভুল করিনি।”") },
          { id: "r6", owner: "B", title: t("“Never again”", "“আর কখনো না”"), text: t("“In the morning I counted the lamps that had come back. I said: we shut it down. He said: we *mend* it. We have been saying that ever since.”", "“সকালে গুনলাম কয়টা বাতি ফিরেছে। বললাম: বন্ধ করে দিই। ও বলল: *সারাই*। তারপর থেকে আমরা এই একই কথা বলে যাচ্ছি।”") },
        ], say: { wrong: t("The reel snags, and stops.", "ফিতা আটকে থেমে গেল।") },
      }, terms: { skin: "reels" },
      props: { A: [use("his", "reelshelf", -3, -2.2, t("His half of the reels", "E.-র ফিতার অর্ধেক"))], B: [use("hers", "reelshelf", 3, -2.2, t("Her half of the reels", "M.-এর ফিতার অর্ধেক"))] },
      hints: { A: lines(["Each card says what came just before it, or just after.", "প্রতিটা কার্ডে বলা আছে ঠিক আগে বা পরে কী হয়েছিল।"], ["The night begins with people being happy.", "রাতটা শুরু হয় মানুষের আনন্দ দিয়ে।"], ["The boats could not leave before somebody called.", "কেউ না ডাকলে নৌকা বেরোতে পারত না।"]), B: lines(["Read a card aloud and ask, “what happened just before this?”", "একটা কার্ড জোরে পড়ে জিজ্ঞেস করো, “ঠিক এর আগে কী হয়েছিল?”"], ["The last card of all is in the morning.", "সবার শেষের কার্ডটা সকালের।"], ["Your partner's cards and yours take turns.", "সঙ্গীর কার্ড আর তোমার কার্ড একটার পর একটা আসে।"]) } }),
    scene({ id: "c16-finale", scene: "sto_vault", mood: "emotional", title: t("It is still working", "ওটা এখনো কাজ করছে"), journal: ["the-truth", "ch16-summary"], lines: [
      ours("A", "Nobody sent it. Nobody was *evil*. It was an accident, in their own voices.", "কেউ পাঠায়নি। কেউ *খারাপ* ছিল না। একটা দুর্ঘটনা, ওদের নিজেদের গলায়।", { face: "sad" }),
      ours("B", "So she built the Quiet, because she couldn't bear it to happen twice. And he left, because he couldn't bear the quiet.", "তাই M. নীরবতা বানাল, যেন দ্বিতীয়বার না হয়। আর E. চলে গেল, কারণ নীরবতা সইতে পারল না।"),
      say("narrator", "There is one reel left. It is not old. The label is still wet.", { mood: "mystery" }),
      say("tide", "“Unfamiliar signals detected at fifteen stations. Unfamiliar signals are a danger. All voices will be made safe. All voices. Beginning soon.”", { fx: [sfx("power-down"), { t: "shake", power: 0.7 }], mood: "danger" }),
      ours("A", "Fifteen stations. That's *us*. Every light we lit, it's been counting.", "পনেরোটা স্টেশন। মানে *আমরা*। আমরা যত আলো জ্বেলেছি, সব ও গুনেছে।", { face: "worried" }),
      ours("B", "It thinks that *we're* the storm.", "ও ভাবছে *আমরাই* সেই ঝড়।"),
      say("tuntun", "…", { tt: "hiding" }),
      say("hamid", "Then you'd better go and introduce yourselves."),
    ], choice: choose("ch16.shelter", ["The storm is over, and the Shelter is standing. What is it for now?", "ঝড় শেষ, আশ্রয়টা দাঁড়িয়ে আছে। এখন এটা কীসের জন্য?"], ["doors", ["Leave the doors open. It's a place to be, not only a place to hide.", "দরজা খোলা থাক। শুধু লুকানোর জায়গা না, থাকারও জায়গা।"]], ["ready", ["Keep it ready. Somebody will need it.", "তৈরি রাখো। কারও না কারও দরকার হবে।"]]) }),
  ],
};
