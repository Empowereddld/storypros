import type { CharacterLook } from "./profile";
import type { WalkPose } from "./paths";

export function mapCharacter(look: CharacterLook, tall: boolean, redraw: () => void) {
  // Use a small fixed WebGL drawing buffer. The main canvas handles the
  // shadow, trails and door light, just as it does for the 2D fallback.
  const canvas = document.createElement("canvas");
  let stage: ReturnType<typeof import("./stage.js").stage> | undefined;
  let disposed = false;
  let loading = true;
  // Avoid flashing the old illustration before a cached model paints.
  // On a slow connection keep the 2D avatar available while it loads.
  const wait = window.setTimeout(() => {
    loading = false;
    if (!disposed && !stage) redraw();
  }, 340);
  function release() {
    const current = stage;
    stage = undefined;
    current?.dispose();
  }
  function lost() {
    window.clearTimeout(wait);
    loading = false;
    release();
    if (!disposed) redraw();
  }
  canvas.addEventListener("webglcontextlost", lost);
  void import("./stage.js")
    .then((module) => {
      if (disposed) return;
      stage = module.stage(canvas);
      stage.replace(look);
      window.clearTimeout(wait);
      loading = false;
      redraw();
    })
    .catch(lost);

  return {
    // Try on a different item without rebuilding the WebGL context and shaders.
    replace(next: CharacterLook) {
      if (disposed || next === look) return;
      look = next;
      try {
        stage?.replace(look);
      } catch {
        release();
      }
    },
    paint(
      c: CanvasRenderingContext2D,
      h: number,
      position: WalkPose,
      time: number,
      moveProgress = 0,
      move = "",
    ) {
      if (!stage) return loading;
      const height = position.height * h;
      const buffer = Math.min(
        720,
        Math.round(h * (tall ? 0.21 : 0.31) * Math.max(1.5, Math.min(devicePixelRatio, 2))),
      );
      try {
        stage.size(Math.round(buffer * 0.74), buffer);
        stage.render({
          ...position,
          time,
          view: "map",
          joy: position.wave,
          framing: look.equipped?.Hats && look.equipped.Hats !== "none" ? [-0.13, 4.7] : undefined,
          shopMove: move,
          moveProgress,
        });
      } catch {
        release();
        return false;
      }
      c.save();
      c.scale(height, height);
      c.scale(1, 0.13);
      const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 0.28);
      gradient.addColorStop(0, "#30103391");
      gradient.addColorStop(1, "#30103300");
      c.fillStyle = gradient;
      c.fillRect(-0.28, -0.28, 0.56, 0.56);
      c.restore();
      c.drawImage(canvas, -0.41 * height, -1.077 * height, 0.82 * height, 1.11 * height);
      return true;
    },
    dispose() {
      disposed = true;
      window.clearTimeout(wait);
      canvas.removeEventListener("webglcontextlost", lost);
      release();
    },
  };
}
