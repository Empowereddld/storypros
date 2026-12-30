import type { Outfit } from "@/services/outfit";
import { plan, type Route } from "./character/paths.js";
import type { CharacterLook } from "./character/profile";
import { mapCharacter } from "./character/mapCharacter";
import { trail } from "../boutique/trails";
import { drawAvatar } from "./avatar";
import { playSound, stopSound } from "./sound";

const { PI, sin, cos, hypot, min, max } = Math;
const clamp = (v: number, a = 0, b = 1) => max(a, min(b, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (x: number, y: number, t: number) => x + (y - x) * t;
// Normalized ground coordinates for each drawing. Last point is the sill.
const routes = [
  [
    [
      [0.392, 0.688],
      [0.356, 0.537],
      [0.3, 0.478],
      [0.202, 0.446],
      [0.22, 0.377],
    ],
    [
      [0.499, 0.679],
      [0.5, 0.527],
      [0.502, 0.412],
    ],
    [
      [0.564, 0.7],
      [0.625, 0.564],
      [0.658, 0.496],
      [0.76, 0.446],
      [0.808, 0.365],
    ],
    [
      [0.365, 0.838],
      [0.287, 0.825],
      [0.23, 0.836],
      [0.186, 0.767],
    ],
    [
      [0.591, 0.817],
      [0.676, 0.781],
      [0.76, 0.812],
      [0.812, 0.757],
    ],
  ],
  [
    [
      [0.474, 0.755],
      [0.509, 0.682],
      [0.431, 0.586],
      [0.454, 0.552],
      [0.285, 0.527],
      [0.325, 0.49],
    ],
    [
      [0.473, 0.75],
      [0.442, 0.597],
      [0.527, 0.53],
      [0.46, 0.482],
      [0.54, 0.392],
      [0.469, 0.344],
      [0.5, 0.273],
    ],
    [
      [0.468, 0.731],
      [0.448, 0.596],
      [0.53, 0.549],
      [0.71, 0.53],
      [0.774, 0.49],
    ],
    [
      [0.423, 0.777],
      [0.307, 0.739],
      [0.25, 0.695],
    ],
    [
      [0.556, 0.778],
      [0.692, 0.744],
      [0.737, 0.696],
    ],
  ],
];
const doors = [
  [
    [0.228, 0.36, 0.029, 0.103],
    [0.5, 0.4, 0.122, 0.245],
    [0.807, 0.358, 0.045, 0.098],
    [0.187, 0.751, 0.044, 0.121],
    [0.812, 0.742, 0.046, 0.111],
  ],
  [
    [0.326, 0.477, 0.059, 0.058],
    [0.5, 0.25, 0.21, 0.127],
    [0.773, 0.481, 0.084, 0.06],
    [0.246, 0.682, 0.076, 0.067],
    [0.737, 0.686, 0.082, 0.06],
  ],
];
const lengths = [
  [1120, 1040, 1100, 910, 955],
  [1070, 1250, 1070, 845, 895],
];
function route(points: number[][], w: number, h: number) {
  // Smooth the corners of the garden paths, then parameterize by distance.
  const out = [points[0]];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[max(0, i - 1)],
      b = points[i],
      c = points[i + 1],
      d = points[min(points.length - 1, i + 2)];
    for (let j = 1; j <= 16; j++) {
      const t = j / 16;
      out.push(
        b.map(
          (n, k) =>
            0.5 *
            (2 * n +
              (-a[k] + c[k]) * t +
              (2 * a[k] - 5 * n + 4 * c[k] - d[k]) * t * t +
              (-a[k] + 3 * n - 3 * c[k] + d[k]) * t * t * t),
        ),
      );
    }
  }
  const dist = [0];
  for (let i = 1; i < out.length; i++)
    dist.push(
      dist[i - 1] + hypot((out[i][0] - out[i - 1][0]) * w, (out[i][1] - out[i - 1][1]) * h),
    );
  const len = dist[dist.length - 1];
  return {
    len,
    at(t: number) {
      const l = len * clamp(t);
      if (l <= 0) return out[0];
      if (l >= len) return out[out.length - 1];
      const i = max(
        1,
        dist.findIndex((n) => n >= l),
      );
      return out[i - 1].map((n, k) =>
        lerp(n, out[i][k], (l - dist[i - 1]) / max(0.000001, dist[i] - dist[i - 1])),
      );
    },
  };
}
function light(
  c: CanvasRenderingContext2D,
  door: number[],
  w: number,
  h: number,
  progress: number,
  portal: boolean,
) {
  const p = ease(clamp(progress));
  if (!p) return;
  const [x, y, b, d] = door.map((n, k) => n * (k % 2 ? h : w));
  c.save();
  c.translate(x, y);
  const grad = c.createRadialGradient(0, -d * 0.55, 1, 0, -d * 0.55, d * 1.1);
  grad.addColorStop(0, portal ? "#ffe4ffeb" : "#fff4c4e8");
  grad.addColorStop(0.65, portal ? "#eaabff73" : "#ffce574f");
  grad.addColorStop(1, "#ffe7af00");
  c.globalAlpha = p;
  c.fillStyle = grad;
  c.fillRect(-d * 1.25, -d * 1.75, d * 2.5, d * 2.5);
  if (!portal) {
    c.save();
    c.beginPath();
    c.moveTo(-b * 0.49, 0);
    c.lineTo(-b * 0.49, -d * 0.64);
    c.bezierCurveTo(-b * 0.49, -d * 1.13, b * 0.49, -d * 1.13, b * 0.49, -d * 0.64);
    c.lineTo(b * 0.49, 0);
    c.closePath();
    c.clip();
    c.fillStyle = "#fff9d5";
    c.fillRect(-p * b * 0.5, -d, p * b, d);
    c.restore();
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      x0 = cos(a) * d * (0.36 + 0.58 * p),
      y0 = -d * 0.56 + sin(a) * d * (0.26 + 0.46 * p) - d * 0.22 * p,
      r = d * (0.043 + 0.045 * sin(i * 8) ** 2);
    c.save();
    c.translate(x0, y0);
    c.beginPath();
    c.moveTo(0, -r * 1.5);
    for (let k = 0; k < 4; k++) {
      c.quadraticCurveTo(r * 0.08, -r * 0.1, r * 1.5, 0);
      c.rotate(PI / 2);
    }
    c.fillStyle = "#fffbe0";
    c.fill();
    c.restore();
  }
  c.restore();
}

interface Trip {
  began: number;
  ms: number;
  steps: number;
  path: ReturnType<typeof route>;
  route3d?: Route;
  dest?: number;
  wave?: boolean;
}
interface Options {
  outfit: Outfit;
  character?: CharacterLook;
  tall: boolean;
  reduce: boolean;
  sound: () => boolean;
  onReady: () => void;
  onTravel: (walking: boolean) => void;
  onEnter: (index: number) => void;
}

export function mountVillage(
  el: HTMLCanvasElement,
  c: CanvasRenderingContext2D,
  { tall, reduce, sound, onReady, onTravel, onEnter, outfit, character }: Options,
) {
  let w = 0,
    h = 0,
    raf = 0,
    travel: Trip | null = null;
  let painted = false;
  let arrived = false;
  let recovery: number | undefined;
  // The Village has larger, tappable signs than the artwork. Start below
  // the two bottom labels, clear of the character's head on narrow phones.
  const home = character
    ? plan(tall, [0.5, tall ? 0.932 : 0.864], [0.5, tall ? 0.932 : 0.864]).sample(0)
    : undefined;
  let position = home;
  const model = character
    ? mapCharacter(character, tall, () => {
        if ((!travel || arrived) && w && h) paint();
      })
    : undefined;
  const base = home ? [home.x, home.y] : tall ? [0.5, 0.956] : [0.5, 0.924];
  const limits = tall ? [0.243, 0.695, 0.95, 0.969] : [0.38, 0.605, 0.915, 0.934];
  if (home) limits[2] = tall ? 0.927 : 0.855;
  let [x, y] = base;
  const scale = () => min((h * (tall ? 0.213 : 0.34)) / 195, w / (tall ? 348 : 211));
  const scaleForPose = () => (position ? (h * position.height) / 195 : scale());
  function paint({
    stride = 0,
    look = 0,
    wave = 0,
    back = arrived,
    p = arrived ? 1 : 0,
    door = arrived ? 1 : 0,
  } = {}) {
    c.clearRect(0, 0, w, h);
    if (travel?.dest != null) light(c, doors[+tall][travel.dest], w, h, door, travel.dest === 1);
    c.save();
    const k = position ? scaleForPose() : scale() * lerp(1, tall ? 0.57 : 0.62, p);
    c.translate(x * w, y * h);
    if (travel && !travel.wave && !reduce && outfit.Trails !== "plain") {
      const [fromX, fromY] = travel.path.at(0);
      trail(c, outfit.Trails, 0, -k * 7, (fromX - x) * w, (fromY - y) * h, k * 0.82);
    }
    if (
      !position ||
      !model?.paint(
        c,
        h,
        position,
        reduce || !travel ? 0 : (performance.now() - travel.began) / 1000,
        wave,
        outfit.Moves,
      )
    ) {
      drawAvatar(c, outfit, k, wave || (position?.wave ? 0.38 : 0), stride, look, back, character);
    }
    c.restore();
    if (!painted && w && h && !model?.isLoading()) {
      painted = true;
      onReady();
    }
  }
  function step(now: number) {
    if (!travel) return;
    if (!w || !h) {
      raf = requestAnimationFrame(step);
      return;
    }
    const { began, ms, path, steps, dest, wave, route3d } = travel;
    const t = clamp((now - began) / ms),
      enter = dest != null;
    if (wave) paint({ wave: t });
    else if (route3d) {
      const walkMs = enter ? ms - arrivalMs : ms;
      const elapsed = now - began;
      const pose = route3d.sample(route3d.duration * clamp(elapsed / walkMs));
      position = pose;
      x = pose.x;
      y = pose.y;
      paint({
        stride: sin(pose.phase) * pose.walk,
        look: sin(pose.yaw),
        back: cos(pose.yaw) < 0,
        door: enter ? (elapsed - walkMs + 200) / (200 + arrivalMs) : 0,
      });
    } else {
      const t0 = enter ? clamp(t / 0.883) : t;
      const p = t0 - (sin(2 * PI * t0) / (2 * PI)) * 0.41;
      const [prev] = path.at(p - 0.048),
        [next] = path.at(p + 0.048);
      const [x1, y1] = path.at(p);
      x = x1;
      y = y1;
      paint({
        stride: sin(steps * 2 * PI * p),
        look: clamp((next - prev) * 14, -1, 1) * min(1, 7 * p, 7 - 7 * p),
        back: enter && t > 0.067,
        p: enter ? p : 0,
        door: enter ? (t - 0.641) / 0.242 : 0,
      });
    }
    if (t < 1) {
      raf = requestAnimationFrame(step);
      return;
    }
    if (enter) {
      // Leave the final door frame and signs untouched while the router loads.
      // The shop and portal unmount the map. Other doors open a dialog over it.
      arrived = true;
      if (dest === 0 || dest === 1) recovery = window.setTimeout(resume, 12_000);
      onEnter(dest);
      return;
    }
    travel = null;
    paint();
  }
  function stop() {
    cancelAnimationFrame(raf);
    window.clearTimeout(recovery);
    if (travel?.dest != null && !arrived) stopSound();
    travel = null;
    arrived = false;
  }
  function returnToClearing() {
    if (!travel) return;
    const entering = travel.dest != null;
    if (entering) [x, y] = travel.path.at(0);
    stop();
    if (position) position = plan(tall, [x, y], [x, y]).sample(0);
    if (entering) onTravel(false);
    paint();
  }
  function cancel() {
    if (!arrived) returnToClearing();
  }
  function resume() {
    if (arrived) returnToClearing();
  }
  function walk(mx: number, my: number, wave = false) {
    if (travel?.dest != null || !w) return;
    stop();
    const nx = clamp(mx, limits[0], limits[1]),
      ny = clamp(my, limits[2], limits[3]);
    if (reduce) {
      if (!wave) {
        x = nx;
        y = ny;
        if (position) position = plan(tall, [x, y], [x, y]).sample(0);
      }
      paint();
      return;
    }
    const path = route(
      [
        [x, y],
        [nx, ny],
      ],
      w,
      h,
    );
    const route3d = position && !wave ? plan(tall, [x, y], [nx, ny]) : undefined;
    if (position && wave) position = plan(tall, [x, y], [x, y]).sample(0);
    travel = {
      route3d,
      ms: wave
        ? position
          ? 1600
          : 1130
        : route3d
          ? clamp(route3d.duration * 880, 310, 1250)
          : clamp(path.len / (scale() * 0.3), 310, 1100),
      began: performance.now(),
      steps: max(1, Math.round(path.len / (scale() * 73))),
      path,
      wave,
    };
    raf = requestAnimationFrame(step);
  }
  const arrivalMs = 120;
  function enter(dest: number) {
    if (travel?.dest != null || !w) return;
    stop();
    const route3d = position && !reduce ? plan(tall, [x, y], dest) : undefined;
    const ms = reduce
      ? 0
      : route3d
        ? clamp(route3d.duration * 710, 950, 2550) + arrivalMs
        : lengths[+tall][dest];
    if (sound())
      playSound(dest === 1 ? "portal" : "door", route3d ? (ms - arrivalMs) / 1000 : ms * 0.000684);
    if (!ms) {
      onEnter(dest);
      return;
    }
    const path = route([[x, y], ...routes[+tall][dest]], w, h);
    travel = {
      ms,
      route3d,
      path,
      steps: clamp(Math.round(path.len / (scale() * 76)), 2, 4),
      began: performance.now(),
      dest,
    };
    onTravel(true);
    raf = requestAnimationFrame(step);
  }
  function resize() {
    const d = min(2, devicePixelRatio || 1);
    w = el.clientWidth;
    h = el.clientHeight;
    if (!w || !h) return;
    if (painted && el.width === Math.round(w * d) && el.height === Math.round(h * d)) return;
    el.width = Math.round(w * d);
    el.height = Math.round(h * d);
    c.setTransform(d, 0, 0, d, 0, 0);
    paint();
  }
  resize();
  const ob = new ResizeObserver(resize);
  ob.observe(el);

  const key = (e: KeyboardEvent) => {
    if (e.key === "Escape") cancel();
  };
  window.addEventListener("keydown", key);
  return {
    enter,
    cancel,
    resume,
    step: (u: number, v: number) => walk(x + u, y + v),
    wave: () => walk(x, y, true),
    tap(cx: number, cy: number) {
      const r = el.getBoundingClientRect(),
        u = cx - r.x,
        v = cy - r.y,
        s = scaleForPose();
      walk(u / w, v / h, Math.abs(u - w * x) < 50 * s && v > y * h - 202 * s && v < y * h + 10 * s);
    },
    destroy() {
      stop();
      model?.dispose();
      ob.disconnect();
      window.removeEventListener("keydown", key);
    },
  };
}
