import type { ChapterDef } from "@tuntun/engine";
import { t } from "../bangla/store";
import { cards, choose, hidden, lines, ours, part, say, scene, sfx, use } from "../helpers";

const NAMES = lines(["Moonmilk", "চাঁদের দুধ"], ["Grandmother's Patience", "দাদির ধৈর্য"], ["Second Thoughts", "আরেকবার ভাবা"], ["Bottled Tuesday", "বোতলভরা মঙ্গলবার"], ["Sleepy Pepper", "ঘুমকাতুরে মরিচ"], ["Honest Vinegar", "সত্যবাদী সিরকা"], ["Echo Syrup", "প্রতিধ্বনির সিরাপ"], ["Dried Laughter", "শুকনো হাসি"], ["Rain, Lightly Used", "একটু ব্যবহার করা বৃষ্টি"]);
const MISHAPS = [
  { id: "hair", text: t("PUFF. Somebody's hair begins, quietly, to glow.", "ভুস! একজনের চুল চুপচাপ জ্বলতে শুরু করল।") },
  { id: "bubbles", text: t("BLOOP. The room fills with bubbles. One of them has Tuntun in it.", "ব্লুপ! ঘর বুদ্বুদে ভরে গেল। একটার ভেতরে টুনটুন।") },
  { id: "small", text: t("HIC. One of you is suddenly rather short.", "হিক! একজন হঠাৎ বেশ খাটো হয়ে গেল।") },
  { id: "float", text: t("WHEEE. Somebody's feet are no longer touching the floor.", "হুইই! কারও পা আর মেঝেতে নেই।") },
];
export const chapter10: ChapterDef = {
  number: 10, id: "alchemist", title: t("The Alchemist's Kitchen", "আলকেমিস্টের রান্নাঘর"),
  roles: {
    A: { name: t("The Reader", "পাঠক"), blurb: t("Has the recipe, the fire, and the tasting spoon.", "রেসিপি, আগুন, আর চাখার চামচ তার হাতে।"), duties: lines(["Reads the recipe aloud", "রেসিপি পড়ে শোনায়"], ["Minds the fire", "আগুন সামলায়"], ["Tastes things, bravely", "সাহস করে চেখে দেখে"]) },
    B: { name: t("The Stirrer", "নাড়ুনি"), blurb: t("Has a shelf without a single label.", "তার তাকে একটাও নাম লেখা নেই।"), duties: lines(["Finds the right bottle", "ঠিক বোতল খুঁজে বের করে"], ["Watches the thermometer", "থার্মোমিটারে নজর রাখে"], ["Stirs, and counts", "নাড়ে, আর গোনে"]) },
  },
  scenes: { alc_path: { w: 24, d: 14, name: "The Mountain Path" }, alc_shop: { w: 20, d: 13, name: "Elowen's Shop" }, alc_garden: { w: 24, d: 14, name: "The Impossible Garden" } },
  achievements: [{ id: "spoonful", when: "complete" }, { id: "steady-hands", when: "noMistakes" }, { id: "hollow-keepsakes", when: "allKeepsakes" }],
  beats: [
    scene({ id: "c10-arrive", scene: "alc_path", mood: "explore", title: t("A shop with a cough", "যে দোকান কাশে"), lines: [
      say("narrator", "The jar from the archive is nearly dark. It will only say one word at a time now, and most of them are ‘mumble’."),
      ours("A", "The archive said there was somebody who could mend these. Up here. She called herself an alchemist.", "পাঠাগারে লেখা ছিল, এগুলো সারানোর মতো একজন আছেন। এখানে, পাহাড়ে। নিজেকে আলকেমিস্ট বলতেন।"),
      ours("B", "That chimney just coughed up a green cloud and said ‘sorry’.", "চিমনিটা এইমাত্র সবুজ ধোঁয়া কেশে ‘দুঃখিত’ বলল।", { face: "surprised" }),
      say("narrator", "Inside, everything glows, drips, or has an opinion.", { scene: "alc_shop" }),
      say("elowen", "Don't sit on the stool, dears, it bites. Don't answer the kettle. I'm Elowen. What have you broken?"),
      ours("A", "It's a memory. We think it's the two people who built the Threadway.", "এটা একটা স্মৃতি। আমাদের মনে হয়, যারা থ্রেডওয়ে বানিয়েছিল তাদের দুজনের।"),
      say("elowen", "Oh, I can *mend* one. I've spent thirty years learning how. I wrote it all down in a book. And then," ), say("elowen", "the book read itself, and left. Three of the things we need are still in the garden. You'll have to go by the poem."),
    ] }),
    part({ id: "garden", is: "match", title: ["Go by the Poem", "কবিতা ধরে খোঁজো"], mood: "explore", tuntun: "A", at: "alc_garden", start: { A: [-3, 3], B: [3, 3] },
      A: ["All Elowen remembers is the rhymes. Read them out.", "এলোয়েনের শুধু ছড়াগুলো মনে আছে। পড়ে শোনাও।"], B: ["The garden is full of odd plants. You can see what each of them does.", "বাগানভরা আজব গাছ। কোনটা কী করে, তুমি দেখতে পাচ্ছ।"],
      done: [["Fill the basket", "ঝুড়ি ভরা"], ["Read poetry to a hedge", "একটা ঝোপকে কবিতা শুনিয়েছ"], ["Recognised a plant by its manners", "আচার-আচরণ দেখে গাছ চিনেছ"], ["Were bitten only twice", "মাত্র দুবার কামড় খেয়েছ"]],
      cfg: {
        things: cards(["shy", ["The first rhyme", "প্রথম ছড়া"], ["“Look at me, I look away. / Look away, and I will stay.”", "“চাইলে আমি মুখ ফেরাই, / না চাইলে ঠিক কাছে যাই।”"]], ["clock", ["The second rhyme", "দ্বিতীয় ছড়া"], ["“I open once, I close by ten, / and never tell the bees again.”", "“একবার ফুটি, দশটায় ঘুম, / মৌমাছিকে বলি না মোটেও শুনুম।”"]], ["cold", ["The third rhyme", "তৃতীয় ছড়া"], ["“The sun is hot. The soup is hot. / Touch me, darling. I am not.”", "“রোদটা গরম, স্যুপটা গরম, / ছুঁয়ে দেখো, আমি নরম-শীতল পরম।”"]], ["gossip", ["The fourth rhyme", "চতুর্থ ছড়া"], ["“Tell me something, tell me true. / By tonight the hill knows too.”", "“কানে কানে একটা কথা বলো, / রাতের আগেই সারা পাহাড় জানল!”"]]),
        homes: cards(["turner", ["The turning fern", "মুখ ঘোরানো ফার্ন"], ["Every frond faces away from you. When you turn round, something taps your shoulder.", "প্রতিটা পাতা তোমার উল্টো দিকে। তুমি ঘুরে দাঁড়ালেই কাঁধে কে যেন টোকা দেয়।"]], ["morning", ["The nine o'clock lily", "নয়টার শাপলা"], ["Wide open now. There is a queue of insects, and a very short list of opening hours.", "এখন পুরো ফুটে আছে। পোকার লম্বা লাইন, আর খোলা থাকার সময় খুবই কম।"]], ["frost", ["The blue thistle", "নীল কাঁটাফুল"], ["Growing in full sun, with ice on every spike.", "কড়া রোদে জন্মেছে, অথচ প্রতিটা কাঁটায় বরফ।"]], ["trumpet", ["The trumpet vine", "শিঙা লতা"], ["You said ‘hello’ to it a minute ago. A bush on the next hill has just said ‘hello’.", "একটু আগে ওকে ‘কেমন আছ’ বলেছিলে। পাশের পাহাড়ের একটা ঝোপ এইমাত্র বলল ‘কেমন আছ’।"]], ["hugger", ["The hugging ivy", "জড়িয়ে ধরা লতা"], ["Holds your hand. Will not give it back.", "তোমার হাত ধরে। আর ছাড়ে না।"]], ["sneeze", ["The sneezing poppy", "হাঁচি দেওয়া পপি"], ["Bless you. Bless you. Bless you.", "হাঁচ্চো। হাঁচ্চো। হাঁচ্চো।"]]),
        pairs: { shy: "turner", clock: "morning", cold: "frost", gossip: "trumpet" },
        reveals: { shy: t("The fern climbs into the basket by itself, as soon as nobody is looking.", "কেউ না তাকাতেই ফার্নটা নিজে নিজে ঝুড়িতে উঠে পড়ল।"), clock: t("The lily closes with a snap. Just in time.", "শাপলাটা খট করে বন্ধ হলো। একদম ঠিক সময়ে ধরেছ।"), cold: t("The thistle freezes the basket. The basket does not mind.", "কাঁটাফুলে ঝুড়িটাই জমে গেল। ঝুড়ি কিছু মনে করেনি।"), gossip: t("Every hill in the valley now knows that you two are nice.", "উপত্যকার সব পাহাড় এখন জানে, তোমরা দুজন ভালো মানুষ।") },
        say: { wrong: t("The plant is offended. It wanted a different poem.", "গাছটা অপমানিত হলো। ও অন্য একটা ছড়া চেয়েছিল।") },
      }, terms: { offer: t("This one", "এটা") },
      props: { A: [use("poem", "mapstand", -3, 0.4, t("Elowen's poem", "এলোয়েনের ছড়া"))], B: [use("beds", "oddplants", 3, -1, t("The flower beds", "ফুলের বাগান"))] },
      keepsake: hidden("k-spoon2", "A", "scarecrow", ["A carved label: “MY TASTING SPOON. If lost, ask the one who stands in the garden and never eats anything.”", "খোদাই করা একটা লেবেল: “আমার চাখার চামচ। হারালে তাকে জিজ্ঞেস করো, যে বাগানে দাঁড়িয়ে থাকে কিন্তু কিছু খায় না।”"], [["scarecrow", 8.6, 1.4, "scarecrow", ["The scarecrow", "কাকতাড়ুয়া"]], ["can", -8.6, 2, "barrel", ["The rain barrel", "বৃষ্টির পানির পিপে"], ["Rain. It says it would rather be asked first.", "বৃষ্টির পানি। বলছে, আগে জিজ্ঞেস করলে ভালো হতো।"]], ["shed", -8.8, -3, "crate", ["A crate of flower pots", "ফুলের টবের বাক্স"], ["Forty pots, stacked by size, and one hedgehog, asleep, also by size.", "মাপ ধরে সাজানো চল্লিশটা টব, আর একটা ঘুমন্ত সজারু, সেটাও মাপমতো।"]]]) }),
    part({ id: "practice", is: "brew", title: ["A Small Practice Potion", "ছোট্ট একটা মহড়া"], mood: "funny", tuntun: "B", at: "alc_shop", start: { A: [-2, 2], B: [2, 2] },
      A: ["You have the recipe and the fire. Describe the bottles, because nobody labelled them.", "রেসিপি আর আগুন তোমার কাছে। বোতলগুলো দেখতে কেমন বর্ণনা করো, কারণ কেউ নাম লেখেনি।"], B: ["You have the shelf, the spoon and the thermometer. Listen for colour, shape, and what it does.", "তাক, চামচ আর থার্মোমিটার তোমার কাছে। রং, আকৃতি আর ওটা কী করে, মন দিয়ে শোনো।"],
      done: [["Survive the practice potion", "মহড়া থেকে বেঁচে ফেরা"], ["Drank something green on purpose", "ইচ্ছা করে সবুজ কিছু খেয়েছ"], ["Stirred the right way round", "ঠিক দিকে নেড়েছ"], ["The shop is still, mostly, a shop", "দোকানটা এখনো মোটামুটি দোকানই আছে"]],
      cfg: { names: NAMES, mishaps: MISHAPS, steps: lines(["It turns the colour of a good morning.", "সুন্দর একটা সকালের রং হলো।"], ["It hums two notes, and waits.", "দুটো সুর গুনগুন করে থামল।"], ["It smells like somewhere you used to live.", "গন্ধটা এমন একটা জায়গার মতো, যেখানে একদিন থাকতে।"], ["It winks. You are nearly sure that it winked.", "চোখ টিপল। প্রায় নিশ্চিত, চোখ টিপেছে।"], ["It becomes very quiet, and very clear.", "একদম চুপ, আর একদম স্বচ্ছ হয়ে গেল।"]) }, terms: { skin: "potion" },
      props: { A: [use("recipe", "recipestand", -2.6, -1.8, t("The recipe and the fire", "রেসিপি আর আগুন"))], B: [use("cauldron", "cauldron", 0.6, -2.4, t("The cauldron and the shelf", "হাঁড়ি আর তাক"))] } }),
    scene({ id: "c10-rhyme", scene: "alc_shop", mood: "funny", title: t("A side effect", "পার্শ্বপ্রতিক্রিয়া"), lines: [
      say("elowen", "Perfect! Now, there may be one very tiny side effect —"),
      ours("A", "I feel quite fine, I feel all right, / but why is my own voice so… light?", "ঠিকই আছি, ভালোই আছি, / কথায় কেন মিলের নাচি?", { face: "surprised" }),
      ours("B", "You're rhyming! Stop it! Stop, I say! / …Oh no. It's got me too. Oh, *hey*.", "মিল দিয়ো না! থামো দেখি! / …হায় রে, আমারও একই নাকি?", { face: "surprised" }),
      say("elowen", "It wears off when you finish each other's sentences. Properly, mind. It's very fussy about scansion."),
      say("tuntun", "Tun. / Tuntuntun.", { tt: "proud", fx: [sfx("tuntun")] }),
    ] }),
    part({ id: "couplets", is: "match", title: ["Speaking in Rhymes", "ছড়ায় ছড়ায় কথা"], mood: "funny", tuntun: "A", at: "alc_shop", start: { A: [-2, 2], B: [2, 2] },
      A: ["You can only say first lines. Say one, and let your partner finish it.", "তুমি শুধু প্রথম লাইন বলতে পারছ। একটা বলো, শেষটা সঙ্গী করুক।"], B: ["You can only say last lines. Find the one that rhymes with your partner's.", "তুমি শুধু শেষ লাইন বলতে পারছ। সঙ্গীর লাইনের সাথে কোনটা মেলে খোঁজো।"],
      done: [["Talk like people again", "আবার মানুষের মতো কথা বলা"], ["Began four poems", "চারটা কবিতা শুরু করেছ"], ["Ended four poems", "চারটা কবিতা শেষ করেছ"], ["Finished each other's sentences", "একজন আরেকজনের কথা শেষ করেছ"]],
      cfg: {
        things: cards(["cat", ["First line", "প্রথম লাইন"], ["“There was a cat who wore a hat,", "“বিড়ালছানা মাথায় দিল লাল টুকটুকে টুপি,"]], ["rain", ["First line", "প্রথম লাইন"], ["“I missed the boat, I missed the train,", "“নৌকা গেল, ট্রেনও গেল, ভিজছি একা বৃষ্টিতে,"]], ["bird", ["First line", "প্রথম লাইন"], ["“My little bird has lost its key,", "“পাখির আমার চাবি হারাল, খুঁজছি সারা ঘরে,"]], ["night", ["First line", "প্রথম লাইন"], ["“If you will hold the lamp up high,", "“তুমি যদি বাতিটা ধরো অন্ধকারের পারে,"]]),
        homes: cards(["hat", ["Last line", "শেষ লাইন"], ["and that, my dear, was that.”", "সবাই দেখে হাসল, ও বলল: চুপি চুপি!”"]], ["again", ["Last line", "শেষ লাইন"], ["and now I'm in the pouring rain.”", "হাসছ তুমি ছাতা হাতে দুষ্টু দুষ্টু দৃষ্টিতে।”"]], ["me", ["Last line", "শেষ লাইন"], ["it only wants to sing for me.”", "গান শোনাতে বসে আছে আমার কাঁধের 'পরে।”"]], ["sky", ["Last line", "শেষ লাইন"], ["we'll find our own way through the sky.”", "পথ আমরা খুঁজে নেব আকাশভরা তারে।”"]], ["cheese", ["Last line", "শেষ লাইন"], ["and that is how I found the cheese.”", "এভাবেই তো পেয়ে গেলাম পনির আর কলা।”"]], ["door", ["Last line", "শেষ লাইন"], ["so kindly do not slam the door.”", "তাই বলি ভাই, দরজাটা আস্তে করে লাগাও।”"]]),
        pairs: { cat: "hat", rain: "again", bird: "me", night: "sky" },
        reveals: { cat: t("One rhyme pops like a soap bubble, and is gone.", "একটা মিল সাবানের বুদ্বুদের মতো ফট করে মিলিয়ে গেল।"), rain: t("Your tongue feels a little more like your own.", "জিভটা আবার একটু নিজের মনে হচ্ছে।"), bird: t("Tuntun takes a small bow.", "টুনটুন ছোট্ট করে মাথা নোয়াল।"), night: t("That one was really rather lovely. Nobody says so.", "এটা সত্যিই খুব সুন্দর হয়েছে। মুখে অবশ্য কেউ বলল না।") },
        say: { wrong: t("It does not rhyme. The kettle sighs.", "মিলল না। কেটলি দীর্ঘশ্বাস ফেলল।") },
      }, terms: { offer: t("This one", "এটা") },
      props: { A: [use("mirrorA", "mirror", -4.4, -2.6, t("Say it to the mirror", "আয়নাকে বলো"))], B: [use("mirrorB", "mirror", 4.4, -2.6, t("Answer the mirror", "আয়নাকে উত্তর দাও"))] } }),
    part({ id: "remedy", is: "brew", title: ["The Remembering", "মনে করানোর ওষুধ"], mood: "puzzle", tuntun: "A", swap: true, at: "alc_shop", start: { A: [-2, 2], B: [2, 2] },
      A: ["This is the real one. Read every line twice, and taste with care.", "এবার আসলটা। প্রতিটা লাইন দুবার পড়ো, আর সাবধানে চাখো।"], B: ["This is the real one. Look twice at every bottle before you pour.", "এবার আসলটা। ঢালার আগে প্রতিটা বোতল দুবার দেখো।"],
      done: [["Brew the Remembering", "মনে করানোর ওষুধ বানানো"], ["Read it like it mattered", "মন দিয়ে পড়েছ"], ["Poured it like it mattered", "মন দিয়ে ঢেলেছ"], ["Gave two people their voices back", "দুটো মানুষের কণ্ঠ ফিরিয়ে দিয়েছ"]],
      cfg: { names: NAMES, mishaps: MISHAPS, steps: lines(["The dark jar flickers.", "নিভে থাকা বয়ামটা একবার কেঁপে উঠল।"], ["Something inside it laughs, very far away.", "ভেতরে কে যেন হাসল, অনেক দূরে।"], ["A door closes, in the jar. Two people are talking.", "বয়ামের ভেতরে একটা দরজা বন্ধ হলো। দুজন কথা বলছে।"], ["You can nearly hear words.", "কথাগুলো প্রায় শোনা যাচ্ছে।"], ["It is warm. The whole room leans in to listen.", "গরম হয়ে উঠেছে। পুরো ঘর কান পাতল।"]) }, terms: { skin: "potion" },
      props: { A: [use("recipe", "recipestand", -2.6, -1.8, t("The recipe and the fire", "রেসিপি আর আগুন"))], B: [use("cauldron", "cauldron", 0.6, -2.4, t("The cauldron and the shelf", "হাঁড়ি আর তাক"))] } }),
    scene({ id: "c10-finale", scene: "alc_shop", mood: "emotional", title: t("Two people, one kitchen table", "দুজন মানুষ, একটা রান্নাঘরের টেবিল"), journal: ["disagreement", "ch10-summary"], lines: [
      say("narrator", "Three drops. The jar drinks them, goes the colour of tea, and then, as if somebody had opened a door:", { fx: [sfx("echo")], cue: "jar" }),
      say("voiceE", "“We cannot keep protecting the world by preventing people from speaking.”"),
      say("voiceM", "“And we cannot allow another signal to bring disaster.”"),
      say("voiceE", "“Then we disagree.”"), say("voiceM", "“Yes. I think we have for some time.”"),
      say("narrator", "Somebody puts down a cup. Somebody else does not say anything."),
      ours("B", "They weren't shouting. I wish they'd been shouting.", "ওরা চেঁচাচ্ছিল না। চেঁচালে বরং ভালো লাগত।", { face: "sad" }),
      ours("A", "“Another signal.” So there was a first one.", "“আরেকটা সংকেত।” মানে প্রথম একটা ছিল।"),
      say("voiceE", "“If you want me, I'll be in Tolliver's Slope. They have a hill that needs holding up.”"),
      say("elowen", "Tolliver's Slope? That's the village that's falling off the mountain, dears. You had better hurry."),
      say("tuntun", "(it has drunk the blue one. it is asleep. it is smiling, somehow.)", { tt: "sleepy" }),
    ], choice: choose("ch10.book", ["Elowen's lost recipe book has come back, and is scratching at the door.", "এলোয়েনের হারানো রেসিপির বই ফিরে এসে দরজায় আঁচড়াচ্ছে।"], ["in", ["Let it in. Everybody deserves a second chapter.", "ঢুকতে দাও। সবারই একটা দ্বিতীয় অধ্যায় পাওনা।"]], ["free", ["Leave the door open, and let it decide.", "দরজা খোলা রাখো, ও নিজেই ঠিক করুক।"]]) }),
  ],
};
