import { avatar, type Outfit } from "@/services/outfit";
import { person } from "../boutique/paint";

// One renderer for the fitting room, the Village and the Story Portal.
export function drawAvatar(
  c: CanvasRenderingContext2D,
  outfit: Outfit,
  scale: number,
  t: number,
  walk: number,
  face: number,
  back = false,
) {
  person(c, avatar(outfit), 0, 0, scale, t ? outfit.Moves : "", t, 0, walk, face, back);
}
