import type { ChapterDef } from "@tuntun/engine";
import { say, scene, sfx, stage, use } from "../helpers";

export const chapter05: ChapterDef = {
  number: 5, id: "rooms", title: "The Rooms That Remember",
  roles: {
    A: { name: "The Explorer", blurb: "Hands on the here and now.", duties: ["Finds and moves real things", "Works the lift, the locks and the pipes", "Sees the hotel as it is"] },
    B: { name: "The Echo Listener", blurb: "One ear in the past.", duties: ["Hears voices and unfinished messages", "Sees reflections of what used to be", "Knows which memory belongs where"] },
  },
  scenes: {
    ht_cliff: { w: 28, d: 16, name: "The Bellwether Hotel" }, ht_lobby: { w: 20, d: 13, name: "The Lobby" }, ht_parlour: { w: 12, d: 9, name: "The Parlour" }, ht_lift: { w: 10, d: 8, name: "The Lift" },
    ht_ballroom: { w: 22, d: 15, name: "The Ballroom" }, ht_gallery: { w: 22, d: 12, name: "The Writing Gallery" }, ht_heart: { w: 18, d: 12, name: "The Heart of the House" }, ht_balcony: { w: 18, d: 10, name: "The Balcony" },
  },
  achievements: [{ id: "checked-out", when: "complete" }, { id: "steady-hands", when: "noMistakes" }, { id: "bellwether-keepsakes", when: "allKeepsakes" }],
  beats: [
    scene({
      id: "c5-arrive", scene: "ht_cliff", mood: "mystery", title: "The Bellwether",
      lines: [
        say("narrator", "The funicular lets them out at the top of the cliff and leaves very quickly for a thing on rails."),
        say("A", "Two hundred windows. Not one light."),
        say("B", "It's been empty since before we were born. Nobody's here."),
        say("narrator", "Somewhere inside, politely, a bell rings.", { fx: [sfx("desk-bell")] }),
        say("A", "…Nobody's here *yet*.", { face: "worried" }),
        say("tuntun", "…", { tt: "hiding" }),
        say("B", "Tuntun? You haven't made a sound since the clock."),
        say("narrator", "The little bird climbs inside {B}'s collar and shuts its eyes, one slightly after the other."),
        say("narrator", "The front doors, which are locked, open."),
      ],
    }),
    stage({
      id: "checkin", mechanic: "checkin", title: "Do You Have a Reservation?", mood: "funny", tuntun: "B",
      cfg: {
        fields: [
          { id: "name", label: "Name of the party", options: ["Mr and Mrs Halloway", "A Party of Two", "Nobody, thank you"], answer: 1, echo: "“…we didn't give our names, only how many of us there were.”", wrong: "How curious. I have no such name. I have no such *ink*." },
          { id: "purpose", label: "Purpose of visit", options: ["Pleasure", "Business", "Listening"], answer: 2, echo: "“…she laughed and said, neither. She said they'd come to hear something.”", wrong: "Nobody comes here for that, madam-or-sir. Not twice." },
          { id: "view", label: "Preferred view", options: ["The sea", "The garden", "A wall"], answer: 2, echo: "“…no more water, please. And no flowers; they make me sneeze.”", wrong: "That room is occupied by a draught." },
          { id: "pets", label: "Pets", options: ["None", "One bird, mechanical", "One bird, opinionated"], answer: 2, echo: "“…‘It isn't mechanical,’ said the other voice. ‘It has views.’”", wrong: "Hm. It says here it has *views*. Try again." },
          { id: "luggage", label: "Luggage", options: ["Two trunks", "One shared suitcase", "A ladder"], answer: 1, echo: "“…there was an argument on the stairs about whose turn it was to carry it.”", wrong: "The luggage cart is laughing at you. I can hear it from here." },
          { id: "wake", label: "Morning call", options: ["Seven o'clock", "Eight seventeen", "Noon"], answer: 1, echo: "“…wake us at the usual time. The time everything stops.”", wrong: "At *that* hour? We are a respectable haunting." },
          { id: "allergies", label: "Allergies", options: ["Shellfish", "Silence", "Cats"], answer: 1, echo: "“…when nobody says anything, I come out in a rash.”", wrong: "The kitchen has been closed for forty years, so that is hardly the danger." },
          { id: "notify", label: "In an emergency, notify", options: ["Next of kin", "The other one", "The authorities"], answer: 1, echo: "“…she pointed at him. He pointed at her. Neither of them looked up.”", wrong: "They will not come. They never come. Next." },
        ],
      },
      scene: { A: "ht_lobby", B: "ht_lobby" }, start: { A: [-1.2, 1.6], B: [2.4, 2.4] },
      objective: { A: "The receptionist is dead, but very organised. Fill in the form. Your partner can hear the last guests' answers.", B: "The form is a blur to you, but the room remembers what was said. Repeat it to your partner." },
      checkpoint: { title: "Check in", A: "Complete the registration form", B: "Ring the porter's bell the correct number of times", joint: "Become guests, officially" },
      props: { A: [use("form", "frontdesk", 0, -2.6, "The front desk")], B: [use("echo", "frontdesk", 0, -2.6, "Listen at the desk"), use("bell", "deskbell", 3.4, -2, "The porter's bell")] },
      hints: {
        A: ["Read the question and all three answers aloud.", "The brass sign on your side explains the bell. Your partner will need it.", "The hour first, then guests, then the lift."],
        B: ["Repeat the echo word for word; the clue is in the phrasing.", "For the bell, tell your partner the hour, the guests and the lift. They have the rules.", "Ring, then stop and wait. The receptionist counts."],
      },
      keepsake: { id: "k-luggage", finder: "A", answer: "suitcase", clue: "An echo, whispering by the stairs: “…not in the trunk, they always look in the trunk. In the little one. With the sticker.”", spots: [{ id: "trunk", x: -7.4, z: 1.4, kind: "trunk", label: "A great steamer trunk", junk: "Another, slightly smaller, trunk. You decide not to open that one." }, { id: "suitcase", x: -5.4, z: 3.6, kind: "suitcase", label: "A little suitcase with a sticker" }, { id: "hatbox", x: 7.6, z: 2.8, kind: "hatbox", label: "A hatbox", junk: "It is full of moths. They are very well dressed." }] },
    }),
    stage({
      id: "thennow", mechanic: "thennow", title: "Then and Now", mood: "mystery", tuntun: "A",
      scene: { A: "ht_parlour", B: "ht_parlour" }, start: { A: [-1.6, 1.8], B: [1.6, 1.8] },
      objective: { A: "First you see the room as it is; then you will see it as it was. Make them match.", B: "First you see the room as it was; then you will see it as it is. Make them match." },
      checkpoint: { title: "Put the room back the way it was", A: "Rearrange, then remember", B: "Remember, then rearrange", joint: "The same nine places, in both times, twice" },
      props: { A: [use("cabinet", "curio", 0, -3, "The cabinet of curiosities")], B: [use("cabinet", "curio", 0, -3, "The cabinet of curiosities")] },
      hints: {
        A: ["Say what is there, colour, object and marking. “The blue one” is not enough.", "Two things exist only in the memory. The one who can see the past has to call them back.", "Go row by row. When it is right, both press Remember."],
        B: ["Describe the top row first: colour, object, marking, or empty.", "Ask which of your objects your partner cannot find; call those into the room.", "After the first room, you swap sight."],
      },
    }),
    stage({
      id: "lift", mechanic: "lift", title: "The Lift That Lies", mood: "funny", tuntun: "B",
      cfg: {
        rooms: [
          { id: "music", name: "The Music Room", now: ["A piano with eleven keys missing.", "Sheet music, folded up small to level a table.", "A hat hung on a metronome."], memory: "“We never did learn the ending. So we played the middle twice as loud.”", thanks: "Eleven missing notes sound, just once, all together." },
          { id: "nursery", name: "The Nursery", now: ["A rocking horse, turned to face the window.", "Pencil marks climbing up the door frame.", "One very small boot."], memory: "“Stand straight. No, no tiptoes. There! You've beaten last summer by an inch.”", thanks: "A new pencil line draws itself, one inch above the rest." },
          { id: "laundry", name: "The Laundry", now: ["Forty folded napkins and one napkin swan.", "A line strung tight from wall to wall.", "A cake of soap, carved into a boat."], memory: "“He asked me to dance between the wet sheets, so that nobody would see he couldn't.”", thanks: "The empty line sways, as if somebody has just ducked under it." },
          { id: "exchange", name: "The Telephone Exchange", now: ["A wall of sockets and hanging cords.", "A stool worn to the shape of one person.", "A cup with two different lipsticks on it."], memory: "“Putting you through. …Putting you through. …I'm sorry, love. I think they've stopped answering.”", thanks: "One small lamp on the switchboard lights. Somebody, somewhere, has picked up." },
          { id: "garden", name: "The Winter Garden", now: ["Dead vines holding up a glass roof.", "A spade, still standing in the soil.", "Two chairs, one either side of a single green pot."], memory: "“Plant it anyway. One of us will be here to see it.”", thanks: "In the green pot, something very small unfolds." },
        ],
      },
      scene: { A: "ht_lift", B: "ht_lift" }, start: { A: [-1.4, 1.4], B: [1.6, 1.8] },
      objective: { A: "The buttons are wired to the wrong floors. Press one, look out, and say what you see.", B: "You hold memories that have lost their rooms. The mirror shows which floor you are truly on." },
      checkpoint: { title: "Return the memories to their rooms", A: "Work out what the buttons really do", B: "Let each memory go where it belongs", joint: "Every memory home" },
      props: { A: [use("buttons", "liftpanel", -2.6, -1.6, "The lift buttons")], B: [use("mirror", "mirror", 2.8, -1.8, "The lift mirror")] },
      hints: {
        A: ["Try every button once and describe the room behind each.", "Your partner can see the true floor number. Make a list together.", "After each memory, two buttons quietly swap."],
        B: ["Read the memory aloud before you go anywhere.", "What would you *see* in a room where that was said?", "Keep track: which floor had the piano? Which had the pencil marks?"],
      },
    }),
    scene({
      id: "c5-ballroom", scene: "ht_ballroom", mood: "funny", title: "An invitation",
      lines: [
        say("narrator", "The lift opens on a ballroom. {A} leans on what turns out to be a lever."),
        say("narrator", "Four hundred candles light. A gramophone the size of a cow clears its throat.", { fx: [sfx("waltz")], cue: "lights-on" }),
        say("receptionist", "At LAST. The orchestra has been waiting since the nineteenth of October. Partners, please."),
        say("B", "Oh no.", { face: "worried" }),
        say("A", "Oh YES.", { face: "happy" }),
        say("receptionist", "House rules. At the Bellwether one does not look at one's own feet. One's *partner* does that."),
        say("tuntun", "…tun?", { tt: "curious", fx: [sfx("tuntun")] }),
        say("B", "That's the first thing it's said all night."),
      ],
    }),
    stage({
      id: "waltz", mechanic: "waltz", title: "The Last Waltz", mood: "emotional", tuntun: "A",
      scene: { A: "ht_ballroom", B: "ht_ballroom" }, start: { A: [-1, 1], B: [1, 1] },
      objective: { A: "Your card shows only your *partner's* steps. Call them out. Listen for yours.", B: "Your card shows only your *partner's* steps. Call them out. Listen for yours." },
      checkpoint: { title: "Dance the unfinished waltz", A: "Call your partner's steps and trust them with yours", B: "Call your partner's steps and trust them with yours", joint: "Reach the end together" },
      props: { A: [use("card", "dancecard", 0, 0, "Your dance card")], B: [use("card", "dancecard", 0, 0, "Your dance card")] },
      hints: {
        A: ["You cannot see your own step. Only your partner can.", "Agree on an order: you call, they call, both move.", "Every fourth step is safe; a stumble will not go back past it."],
        B: ["You cannot see your own step. Only your partner can.", "Say the next step a beat early.", "Bowing at a lamp is not a failure. It is a style."],
      },
    }),
    stage({
      id: "letters", mechanic: "letters", title: "Letters Never Sent", mood: "emotional", tuntun: "B", swap: true,
      cfg: {
        desk: [0, -0.4],
        letters: [
          { id: "violin", title: "The first envelope", postmark: "“M. Arkwright, second violin.” The stamp was never licked.", voice: "“I kept the one you snapped, the night of the storm. I told you I threw it away. I have tuned everything I own to it since.”", object: "string", ghost: "arkwright", ending: "“You *kept* it? …Oh, you sentimental idiot. Play it for me.”" },
          { id: "clerk", title: "The second envelope", postmark: "“Whoever keeps the night desk.” Folded eleven times, very small.", voice: "“You always pretended not to see me come in late. You left it burning in the window, and said it was for the moths.”", object: "candle", ghost: "clerk", ending: "“It was never for the moths, miss. I hope you knew that. I rather think you did.”" },
          { id: "captain", title: "The third envelope", postmark: "“Captain I. Sorrel, aboard.” The address is in a child's handwriting.", voice: "“You said it would float if I folded it right. It did! It went all the way out. I thought it would bring you back.”", object: "boat", ghost: "captain", ending: "“It did, little one. It just took the long way round.”" },
        ],
        objects: [
          { id: "string", label: "a coil of violin string", kind: "string", at: [-8, -2.6] }, { id: "candle", label: "a stub of candle", kind: "candle", at: [8.4, -2] }, { id: "boat", label: "a paper boat", kind: "boat", at: [-5.4, 3.4] },
          { id: "medal", label: "a tarnished medal", kind: "medal", at: [5, 3.6] }, { id: "thimble", label: "a silver thimble", kind: "thimble", at: [-2.6, -4.2] }, { id: "glove", label: "a single white glove", kind: "glove", at: [3.6, -4.2] },
        ],
        ghosts: [
          { id: "arkwright", name: "the one tapping time", look: "musician", at: [-6.4, 0.6] }, { id: "clerk", name: "the one watching the door", look: "clerk", at: [6.6, 0.8] },
          { id: "captain", name: "the one facing the sea", look: "captain", at: [2.8, 2.6] }, { id: "cook", name: "the one stirring nothing", look: "cook", at: [-3, 2.6] },
        ],
      },
      scene: { A: "ht_gallery", B: "ht_gallery" }, start: { A: [-1, 1.4], B: [1, 1.4] },
      objective: { A: "Read the envelope aloud. Find the keepsake your partner's voice describes, and bring it to the desk.", B: "You hear the letter. Tell your partner what it speaks of — and find the ghost named on the envelope." },
      checkpoint: { title: "Deliver three letters, forty years late", A: "Bring the right keepsake", B: "Call the right ghost", joint: "Three letters, delivered" },
      props: { A: [use("desk", "writingdesk", 0, -0.4, "The writing desk")], B: [use("listen", "writingdesk", 0, -0.4, "Listen to the letter")] },
      hints: {
        A: ["The envelope tells you who. Only your partner hears about the object.", "Pick something up, carry it to the desk, and offer it.", "Ask what it does. Does it burn? Float? Snap?"],
        B: ["The letter tells you what. Only your partner can read who it is for.", "Look at what each ghost is doing. It is what they did in life.", "You both have to choose before anything happens."],
      },
      keepsake: { id: "k-key17", finder: "A", answer: "plant", clue: "An echo, very faint: “Room seventeen's key? It's in with the fern. Everything I love is in with the fern.”", spots: [{ id: "plant", x: 9.4, z: 3.6, kind: "ferns", label: "A long-dead fern" }, { id: "vase", x: -9.4, z: 3.4, kind: "pot", label: "A tall vase", junk: "Marbles. Somebody lost all of them in here." }, { id: "clock", x: 9.6, z: -4, kind: "grandclock", label: "A silent clock", junk: "It says it is later than you think. It is not. You checked." }] },
    }),
    scene({
      id: "c5-choice", scene: "ht_gallery", mood: "emotional", title: "What is left on the desk",
      lines: [
        say("narrator", "There are more letters. Hundreds, in the drawers, all addressed, none posted."),
        say("B", "They thought they'd get round to it."),
        say("A", "Everybody thinks that."),
        say("tuntun", "Tun. Tun-tun.", { tt: "sad", fx: [sfx("tuntun")] }),
        say("B", "I think it used to carry them. I think that's what it was *for*."),
      ],
      choice: { id: "ch5.letters", prompt: "What should become of the letters that were never sent?", options: [{ id: "deliver", label: "Take them along. Deliver every one we can." }, { id: "keep", label: "Leave them here, with the lights on, for whoever comes looking." }] },
    }),
    stage({
      id: "heart", mechanic: "heart", title: "The Mechanical Heart", mood: "danger", tuntun: "A",
      scene: { A: "ht_heart", B: "ht_heart" }, start: { A: [-3, 2.6], B: [3, 2.6] },
      objective: { A: "The left half of the heart is yours. Your light has to leave exactly where your partner's half can catch it.", B: "The right half of the heart is yours. Tell your partner which row you need the light to arrive in." },
      checkpoint: { title: "Restart the heart of the house", A: "Repair the left chamber", B: "Repair the right chamber", joint: "Light all the way through, then a heartbeat, turn by turn" },
      props: { A: [use("left", "heartpanel", -2.4, -2, "The left chamber")], B: [use("right", "heartpanel", 2.4, -2, "The right chamber")] },
      hints: {
        A: ["Light enters at the arrow on your left edge. Follow it, one pipe at a time.", "Count rows from the top. Say which row your light leaves in.", "For the heartbeat: you, them, you, them. Leave space."],
        B: ["Work backwards from the arrow on your right edge.", "Tell your partner the row where your pipes can take the light in.", "For the heartbeat: them, you, them, you. Leave space."],
      },
    }),
    scene({
      id: "c5-finale", scene: "ht_heart", mood: "emotional", title: "The whole of the message", journal: ["quiet-tide", "ch5-summary"],
      lines: [
        say("narrator", "The heart beats. All through the hotel, doors open. Every room lets go of what it was holding.", { fx: [sfx("heartbeat")], cue: "release" }),
        say("recording", "“Marguerite Vale. This is for whoever comes after.”", { mood: "mystery" }),
        say("recording", "“There was a night when someone sent a false signal down the Threadway. ‘Come to the water, it is safe.’ In our own voices. Nineteen boats. We never found out who.”"),
        say("recording", "“So Eskil and I built something to stop it ever happening again. A tide of quiet, to swallow any message that might hurt somebody.”"),
        say("recording", "“It worked. Then it went on working. It can't tell a lie from a lullaby, you see. We never taught it the difference. We didn't know how.”"),
        say("B", "The Quiet Tide. It isn't a monster."),
        say("A", "It's a promise somebody forgot to end."),
        say("recording", "“All eighteen, together, could teach it. It takes two at every station: one to speak, one to listen. We ran out of people who would do both. — If you're hearing this, then I suppose we didn't. Hello. Mind the bird, it bites when it's happy.”", { mood: "emotional" }),
        say("tuntun", "TUN! TUN TUN TUN!", { tt: "happy", fx: [sfx("tuntun")] }),
        say("A", "Ow!", { face: "happy" }),
        say("narrator", "On the balcony the map unfolds by itself. Five marks burn gold. Thirteen begin, very faintly, to glow.", { scene: "ht_balcony", cue: "map", mood: "victory" }),
        say("B", "{A}. Above the clouds. Is that… a star?", { mood: "mystery" }),
        say("A", "Stars don't change direction.", { cue: "orbit" }),
        say("narrator", "High over the ocean, something small and patient crosses the sky from left to right, blinking: low, then high. Low, then high. As if it has been asking the same question for forty years."),
      ],
      choice: { id: "ch5.promise", prompt: "Before you go, the house would like to remember one thing about you.", options: [{ id: "two", label: "“That there were two of us.”" }, { id: "laughed", label: "“That we laughed. In here. Quite a lot.”" }] },
    }),
  ],
};
