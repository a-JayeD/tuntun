/** Everything about how a player looks. Every option is open to everyone; nothing is tied to gender. */
export interface Look {
  build: number; height: number; skin: number; hair: number; hairColour: number; face: number;
  outfit: string; accent: number; extra: number;
}
export const SKINS = ["#f6d7bd", "#eebd97", "#d99f74", "#c08457", "#a06a42", "#7f4f31", "#5f3a25", "#442a1d"];
export const HAIR_COLOURS = ["#1d1a1e", "#3f2a22", "#6d4126", "#a5672f", "#d8a85a", "#b9412f", "#d9d3cb", "#3e6f86", "#7a4c8c", "#4f7f58"];
export const HAIR_STYLES = ["Cropped", "Curls", "Bob", "Long", "Bun", "Undercut", "Braids", "Headwrap"];
export const BUILDS = ["Slight", "Steady", "Broad"];
export const HEIGHTS = ["Short", "Middling", "Tall"];
export const FACES = ["Bright", "Dry", "Dreamy", "Stern"];
export const ACCENTS = ["#e0a33e", "#c8553d", "#3f8f8a", "#5b6fb5", "#8a5a9e", "#6d9a4b", "#d9789a", "#e8ddc7"];
export const EXTRAS = ["Nothing", "Round glasses", "Scarf", "Satchel", "Flat cap", "Flower"];
export const PRONOUNS = ["they/them", "she/her", "he/him", "she/they", "he/they", "just my name"];
export interface OutfitDef { id: string; name: string; blurb: string; top: string; bottom: string; trim: string; boots: string; cut: "coat" | "jumper" | "waistcoat" | "smock" | "raincoat" | "jacket"; unlock: string | null }
/** `unlock` is the achievement that earns it; null means everyone has it from the start. */
export const OUTFITS: OutfitDef[] = [
  { id: "harbour", name: "Harbour coat", blurb: "Salt-stiff and dependable.", top: "#2f4a5c", bottom: "#3a332f", trim: "#d9b26a", boots: "#2a211d", cut: "coat", unlock: null },
  { id: "jumper", name: "Big jumper", blurb: "Somebody's aunt made it. Somebody's aunt is a genius.", top: "#a8553d", bottom: "#454a55", trim: "#e9d8b4", boots: "#33261f", cut: "jumper", unlock: null },
  { id: "waistcoat", name: "Waistcoat", blurb: "For people who own a pocket watch, or would like to.", top: "#5a4a63", bottom: "#2e2d38", trim: "#d3a94f", boots: "#1f1a1c", cut: "waistcoat", unlock: null },
  { id: "smock", name: "Painter's smock", blurb: "Mostly clean.", top: "#cfc3a5", bottom: "#5c6b5a", trim: "#7d9d8f", boots: "#4a382b", cut: "smock", unlock: null },
  { id: "raincoat", name: "Yellow raincoat", blurb: "Visible from space.", top: "#dda32f", bottom: "#33424e", trim: "#8a5f17", boots: "#3b4a3a", cut: "raincoat", unlock: null },
  { id: "keeper", name: "Keeper's uniform", blurb: "Aster Beacon issue. Brass buttons, all present.", top: "#1f3550", bottom: "#1d2230", trim: "#f0c45c", boots: "#17141a", cut: "coat", unlock: "first-light" },
  { id: "castaway", name: "Castaway patchwork", blurb: "It used to be a sail. It remembers.", top: "#b79a6a", bottom: "#6b5a44", trim: "#c8553d", boots: "#4f3d2c", cut: "smock", unlock: "rescued" },
  { id: "lantern", name: "Lantern apron", blurb: "The stains are load-bearing.", top: "#7c2f33", bottom: "#2f2a2c", trim: "#f2e3bf", boots: "#231c1c", cut: "waistcoat", unlock: "full-house" },
  { id: "detective", name: "Detective's coat", blurb: "Collar up at all times.", top: "#6d6153", bottom: "#37352f", trim: "#b7a888", boots: "#29231d", cut: "coat", unlock: "case-closed" },
  { id: "evening", name: "Hollow Tide evening wear", blurb: "You have been here before. You looked wonderful.", top: "#223a3f", bottom: "#182326", trim: "#d6c08a", boots: "#101416", cut: "jacket", unlock: "checked-out" },
  { id: "flight", name: "Flight suit", blurb: "Rated for one enormous fall.", top: "#dcd6c8", bottom: "#5a6470", trim: "#d9622f", boots: "#2b3036", cut: "jumper", unlock: "star-sailors" },
  { id: "conductor", name: "Conductor's coat", blurb: "Smells of coal, steam and excellent manners.", top: "#7a2430", bottom: "#2a2a34", trim: "#e6b04a", boots: "#1d181a", cut: "coat", unlock: "all-aboard" },
  { id: "baker", name: "Dawn smock", blurb: "Flour never quite comes out.", top: "#a98bc0", bottom: "#6a5a4c", trim: "#f6ecd6", boots: "#4a3a30", cut: "smock", unlock: "still-warm" },
  { id: "ranger", name: "Wood jacket", blurb: "Does not rustle.", top: "#5f6b45", bottom: "#4a4434", trim: "#c9a45a", boots: "#33291f", cut: "jacket", unlock: "held-still" },
  { id: "listener", name: "Listener's coat", blurb: "For somebody who heard, and answered.", top: "#e6dac0", bottom: "#2f4a5c", trim: "#e6b04a", boots: "#2a211d", cut: "coat", unlock: "listening-tide" },
];
export const DEFAULT_LOOK: Look = { build: 1, height: 1, skin: 2, hair: 1, hairColour: 1, face: 0, outfit: "harbour", accent: 0, extra: 0 };
