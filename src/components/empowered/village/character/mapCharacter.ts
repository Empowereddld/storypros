import type { CharacterLook } from "./profile";
import type { WalkPose } from "./paths";
import type { CharacterStage } from "./stage";

type RoomAvatar = {
  canvas: HTMLCanvasElement;
  stage: CharacterStage;
  key: string;
  still?: HTMLCanvasElement;
};

// Retain a single unmounted room's renderer just long enough for the next
// room to claim it. A mounted room always has exclusive use of its canvas.
let idle: RoomAvatar | undefined;
let expiry: number;
// Remember the already imported module, never a saved child's appearance.
// Returning from the reader can then paint on the first frame even after
// the previous room's renderer was released.
let createStage: typeof import("./stage.js").stage | undefined;
export async function warmStage() {
  createStage ??= (await import("./stage.js")).stage;
}
function claim() {
  const avatar = idle;
  if (avatar) {
    idle = undefined;
    window.clearTimeout(expiry);
    window.removeEventListener("pagehide", discard);
    avatar.canvas.removeEventListener("webglcontextlost", discard);
  }
  return avatar;
}
function discard() {
  claim()?.stage.dispose();
}
function park(avatar: RoomAvatar) {
  discard();
  idle = avatar;
  avatar.canvas.addEventListener("webglcontextlost", discard);
  window.addEventListener("pagehide", discard);
  expiry = window.setTimeout(discard, 4000);
}

// The rooms read separate look objects. Moves, dances and trails are
// applied during playback and don't change the 3D model.
function dress(avatar: RoomAvatar, look: CharacterLook) {
  const { equipped, skin, hair, style, face, outfit, glasses, aids } = look;
  const key = JSON.stringify([
    skin,
    hair,
    style,
    face,
    outfit,
    glasses,
    aids,
    equipped?.Tops,
    equipped?.Shoes,
    equipped?.Hats,
    equipped?.Extras,
  ]);
  if (key === avatar.key) return;
  avatar.stage.replace(look);
  avatar.key = key;
  avatar.still = undefined;
}

export function mapCharacter(look: CharacterLook, tall: boolean, redraw: () => void) {
  let avatar = claim();
  let disposed = false;
  let loading = !avatar;
  let wait: number | undefined;
  function release(reuse = false) {
    const current = avatar;
    avatar = undefined;
    if (!current) return;
    current.canvas.removeEventListener("webglcontextlost", lost);
    if (reuse) park(current);
    else current.stage.dispose();
  }
  function lost() {
    window.clearTimeout(wait);
    loading = false;
    release();
    if (!disposed) redraw();
  }
  function update() {
    if (!avatar) return;
    try {
      dress(avatar, look);
    } catch {
      release();
    }
  }
  if (!avatar && createStage) {
    try {
      const canvas = document.createElement("canvas");
      avatar = { canvas, stage: createStage(canvas), key: "" };
    } catch {
      // Use the 2D fallback immediately when WebGL is unavailable.
      loading = false;
    }
  }
  if (avatar) {
    loading = false;
    // Room canvases paint synchronously on mount. No second redraw needed.
    avatar.canvas.addEventListener("webglcontextlost", lost);
    update();
  } else if (loading) {
    // A late import must not replace a visible fallback midway through the walk.
    wait = window.setTimeout(lost, 4000);
    void warmStage()
      .then(() => {
        if (disposed || !loading || !createStage) return;
        const canvas = document.createElement("canvas");
        avatar = { canvas, stage: createStage(canvas), key: "" };
        canvas.addEventListener("webglcontextlost", lost);
        window.clearTimeout(wait);
        loading = false;
        update();
        redraw();
      })
      .catch(lost);
  }

  return {
    isLoading: () => loading,
    replace(next: CharacterLook) {
      if (disposed) return;
      look = next;
      update();
    },
    paint(
      c: CanvasRenderingContext2D,
      h: number,
      position: WalkPose,
      time: number,
      moveProgress = 0,
      move = "",
    ) {
      if (!avatar) return loading;
      const { stage, canvas } = avatar;
      const height = position.height * h;
      const buffer = Math.min(
        720,
        Math.round(h * (tall ? 0.25 : 0.31) * Math.max(1.5, Math.min(devicePixelRatio, 2))),
      );
      // The village and the portal use the same forward-facing pose. Keep a
      // small copy before walking turns the model away from the camera.
      const rest = !moveProgress && !time && !position.yaw && !position.walk && !position.wave;
      let picture = rest ? avatar.still : undefined;
      if (!picture || picture.height < Math.min(buffer, height * Math.min(2, devicePixelRatio))) {
        try {
          stage.size(Math.round(buffer * 0.74), buffer);
          stage.render({
            ...position,
            time,
            view: "map",
            joy: position.wave,
            framing:
              look.equipped?.Hats && look.equipped.Hats !== "none" ? [-0.13, 4.7] : undefined,
            shopMove: move,
            moveProgress,
          });
        } catch {
          release();
          return false;
        }
        if (rest) {
          const still = document.createElement("canvas");
          still.width = canvas.width;
          still.height = canvas.height;
          const context = still.getContext("2d");
          if (context) {
            context.drawImage(canvas, 0, 0);
            avatar.still = still;
          }
        }
        picture = canvas;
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
      c.drawImage(picture, -0.41 * height, -1.077 * height, 0.82 * height, 1.11 * height);
      return true;
    },
    dispose() {
      disposed = true;
      window.clearTimeout(wait);
      release(true);
    },
  };
}
