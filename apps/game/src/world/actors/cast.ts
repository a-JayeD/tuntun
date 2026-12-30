import { DEFAULT_LOOK, type Look } from "@tuntun/protocol";
import type { Quality } from "../materials";
import { type Creature, Tuntun, cat, goat } from "./creatures";
import { Person, type PersonSpec } from "./person";

const l = (o: Partial<Look>): Look => ({ ...DEFAULT_LOOK, ...o });
/** Everyone who is not a player. */
const CAST: Record<string, PersonSpec> = {
  orsolo: { look: l({ skin: 3, hair: 0, hairColour: 6, build: 2, height: 2, outfit: "raincoat" }), npc: { beard: "#d9d3cb", hat: "sou", top: "#c58a26" } },
  pell: { look: l({ skin: 1, hair: 4, hairColour: 6, build: 0, height: 0, extra: 1, outfit: "waistcoat" }), npc: { shawl: "#6b4a6e", top: "#48566b", bottom: "#4a3f4c" } },
  wren: { look: l({ skin: 4, hair: 6, hairColour: 0, build: 0, height: 0, accent: 1, outfit: "jumper" }), npc: { child: true, top: "#3f8f8a", trim: "#f0c45c" } },
  bastian: { look: l({ skin: 6, hair: 5, hairColour: 0, build: 2, height: 1, outfit: "waistcoat" }), npc: { apron: "#e8ddc7", top: "#8a3f35" } },
  ilka: { look: l({ skin: 0, hair: 2, hairColour: 3, build: 1, height: 1, accent: 6, outfit: "smock" }), npc: { shawl: "#b9544b", top: "#5b7a86" } },
  sailor: { look: l({ skin: 5, hair: 1, hairColour: 0, height: 2, outfit: "jumper", extra: 2, accent: 2 }), npc: { hat: "cap", top: "#e6e1d4", trim: "#2f4a5c", bottom: "#2f4a5c" } },
  baker: { look: l({ skin: 2, hair: 3, hairColour: 4, build: 2, outfit: "smock" }), npc: { apron: "#f4efe4", hat: "kerchief", top: "#d9a066" } },
  merchant: { look: l({ skin: 3, hair: 0, hairColour: 2, build: 2, outfit: "waistcoat" }), npc: { apron: "#5c6b5a", hat: "cap", beard: "#6d4126" } },
  finch: { look: l({ skin: 6, hair: 7, hairColour: 0, build: 0, height: 2, accent: 0, extra: 1, outfit: "detective" }), npc: { top: "#6b5a3c", trim: "#d9a441" } },
  receptionist: { look: l({ skin: 0, hair: 4, hairColour: 0, build: 0, height: 2, outfit: "evening", accent: 7 }), npc: { ghost: true, top: "#7fb7b3", bottom: "#5f9593", trim: "#e8f4ea" } },
  musician: { look: l({ skin: 0, hair: 0, hairColour: 6, height: 2, outfit: "evening" }), npc: { ghost: true, top: "#79aeb0", bottom: "#5f9593", trim: "#f0f7ea" } },
  clerk: { look: l({ skin: 0, hair: 5, hairColour: 0, outfit: "waistcoat", extra: 1 }), npc: { ghost: true, top: "#86bdb5", bottom: "#5f9593", trim: "#f0f7ea" } },
  captain: { look: l({ skin: 0, hair: 0, hairColour: 6, build: 2, height: 2, outfit: "coat" }), npc: { ghost: true, beard: "#d8ece6", hat: "captain", top: "#5f949c", bottom: "#4d7d84", trim: "#f0f7ea" } },
  cook: { look: l({ skin: 0, hair: 1, hairColour: 6, build: 2, outfit: "smock" }), npc: { ghost: true, hat: "chef", apron: "#e4f3ec", top: "#8cc3bb", bottom: "#5f9593" } },
};
export type Actor = Person | Creature;
export function cast(id: string, q: Quality): Actor | null {
  if (id === "goat") return goat(q);
  if (id === "cat" || id === "magistrate") return cat(q);
  if (id === "tuntun") return new Tuntun(q);
  const spec = CAST[id === "arkwright" ? "musician" : id];
  return spec ? new Person(spec, q) : null;
}
