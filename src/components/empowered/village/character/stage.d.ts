import type { CharacterLook } from "./profile";
export interface CharacterStage {
  replace(look: CharacterLook): void;
  render(pose?: Record<string, unknown>): void;
  size(width: number, height: number): void;
  dispose(): void;
}
export function stage(canvas: HTMLCanvasElement): CharacterStage;
