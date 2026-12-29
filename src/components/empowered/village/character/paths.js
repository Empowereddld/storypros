// Foot positions on the original 1672 × 941 and 941 × 1672 paintings.
// The last few pixels of each path are the step just outside its door.
export const places = [
  { title: "Shop", x: 0.228, y: 0.378, px: 0.326, py: 0.49 },
  { title: "Story Portal", x: 0.502, y: 0.422, px: 0.5, py: 0.272 },
  { title: "Take Flight", x: 0.807, y: 0.375, px: 0.773, py: 0.494 },
  { title: "My Room", x: 0.187, y: 0.77, px: 0.246, py: 0.695 },
  { title: "Community", x: 0.812, y: 0.762, px: 0.737, py: 0.699 },
];

const { PI, sin, cos, atan2, hypot, min, max } = Math;
const tau = PI * 2;
const clamp = (n) => max(0, min(1, n));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const wrap = (angle) => atan2(sin(angle), cos(angle));
const between = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

// Shared nodes let a journey between two doors follow the shortest garden
// path, with no walk to the bottom of the square and back up the same road.
function waypoints(portrait, from, to, original) {
  const square = portrait ? [0.5, 0.855] : [0.5, 0.864];
  const hub = portrait ? [0.496, 0.757] : [0.5, 0.762];
  const lane = [
    [0.5, 0.68],
    [0.45, 0.615],
    [0.47, 0.568],
  ];
  const fork = [...lane, [0.53, 0.536]];
  const roads = portrait
    ? [
        [...lane, [0.4, 0.538], [0.25, 0.52], [0.27, 0.497]],
        [
          ...fork,
          [0.502, 0.505],
          [0.48, 0.486],
          [0.5, 0.46],
          [0.552, 0.423],
          [0.476, 0.374],
          [0.478, 0.34],
          [0.502, 0.309],
        ],
        [...fork, [0.72, 0.521], [0.744, 0.51]],
        [
          [0.402, 0.738],
          [0.294, 0.729],
        ],
        [
          [0.613, 0.744],
          [0.722, 0.729],
        ],
      ]
    : [
        [
          [0.398, 0.697],
          [0.368, 0.579],
          [0.363, 0.529],
          [0.296, 0.485],
          [0.202, 0.445],
          [0.209, 0.407],
        ],
        [
          [0.504, 0.652],
          [0.505, 0.55],
          [0.503, 0.49],
        ],
        [
          [0.59, 0.69],
          [0.623, 0.589],
          [0.626, 0.537],
          [0.663, 0.496],
          [0.784, 0.441],
          [0.795, 0.399],
        ],
        [
          [0.39, 0.806],
          [0.288, 0.819],
          [0.232, 0.808],
        ],
        [
          [0.62, 0.805],
          [0.686, 0.811],
          [0.763, 0.803],
        ],
      ];
  function path(i) {
    if (i === -1) return [hub, square];
    const d = places[i];
    // Stop just beside the steps. The door and the child's face both stay visible.
    if (!original) {
      if (i === 3) return [hub, ...roads[i].slice(0, -1), portrait ? [0.345, 0.708] : [0.24, 0.78]];
      if (i === 4)
        return [hub, ...roads[i].slice(0, -1), portrait ? [0.641, 0.712] : [0.761, 0.775]];
      if (i === 0)
        return [hub, ...roads[i].slice(0, -1), portrait ? [0.242, 0.505] : [0.176, 0.403]];
      if (i === 2)
        return [hub, ...roads[i].slice(0, -1), portrait ? [0.72, 0.513] : [0.756, 0.406]];
    }
    return [hub, ...roads[i], portrait ? [d.px, d.py] : [d.x, d.y]];
  }
  const a = path(from),
    b = path(to);
  if (from === to) return [a.at(-1)];
  let k = 0;
  while (a[k + 1] && a[k + 1] === b[k + 1]) k++;
  const points = [...a.slice(k + 1).reverse(), ...b.slice(k)];
  // Enter the plaza diagonally instead of pivoting at the central junction.
  if (from === -1 || to === -1) {
    const dest = max(from, to);
    if (!portrait || dest > 2) {
      const i = points.indexOf(hub);
      const road = points[i + (from === -1 ? 1 : -1)];
      points[i] = between(square, road, 0.55);
    }
  }
  return points;
}

// Round the corners but never overshoot the path at a doorway.
function rounded(points) {
  for (let pass = 0; pass < 5; pass++) {
    const curve = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      curve.push(between(a, b, 0.25), between(a, b, 0.75));
    }
    curve.push(points.at(-1));
    points = curve;
  }
  return points;
}

export function plan(portrait, from, to, original = false) {
  const aspect = portrait ? 941 / 1672 : 1672 / 941;
  const baseHeight = portrait
    ? (y) => mix(0.132, 0.23, clamp((y - 0.272) / 0.583))
    : (y) => mix(0.219, 0.34, clamp((y - 0.375) / 0.47));
  // Perspective is exaggerated in the map painting. Keep the avatar
  // legible on the plaza and ease to a smaller size on the last steps.
  function heightAt(x, y) {
    if (original) return baseHeight(y);
    let factor = 0.74;
    for (const [id, spot] of places.entries()) {
      const dx = (x - (portrait ? spot.px : spot.x)) * aspect,
        dy = y - (portrait ? spot.py : spot.y);
      const d = hypot(dx, dy);
      const near = id === 1 ? 0.76 : id < 3 ? 0.62 : 0.5;
      factor = Math.min(factor, mix(near, 0.74, smooth(d / (portrait ? 0.148 : 0.33))));
    }
    return factor * baseHeight(y);
  }
  // The user can start a trip anywhere in the clearing, or walk freely
  // between two points. Keep the same gait and scale as the named routes.
  const points = Array.isArray(to)
    ? [from, to]
    : waypoints(portrait, Array.isArray(from) ? -1 : from, to, original);
  if (Array.isArray(from)) points[0] = from;
  if (points.length === 2 && points[0][0] === points[1][0] && points[0][1] === points[1][1])
    points.pop();
  if (points.length === 1) {
    const [x, y] = points[0];
    return {
      duration: 0,
      sample: () => ({
        x,
        y,
        height: heightAt(x, y),
        yaw: 0,
        phase: 0,
        walk: 0,
        wave: 0,
      }),
    };
  }
  const curve = rounded(points);
  // Express the route in walking cycles, correcting for apparent size in
  // depth. This locks the legs to distance even during speed changes.
  const dist = [0];
  for (let i = 1; i < curve.length; i++) {
    const [x, y] = curve[i],
      [px, py] = curve[i - 1];
    const stride = (2.1 / 4) * heightAt((x + px) / 2, (y + py) / 2);
    const d = hypot(aspect * (x - px), (y - py) * (portrait ? 0.81 : 0.93));
    dist.push(dist[i - 1] + d / stride);
  }
  const length = dist.at(-1);
  function position(d) {
    if (d <= 0) return curve[0];
    if (d >= length) return curve.at(-1);
    let lo = 0,
      hi = dist.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (dist[mid] < d) lo = mid;
      else hi = mid;
    }
    return between(curve[lo], curve[hi], (d - dist[lo]) / (dist[hi] - dist[lo]));
  }
  // Look into a bend a little before reaching the corner. Unwrap heading
  // so the shoulders don't spin around while crossing the north direction.
  const heading = [];
  for (let i = 0; i <= 128; i++) {
    const d = (length * i) / 128;
    const [px, py] = position(d - 0.21),
      [x, y] = position(d + 0.3);
    const angle = atan2(aspect * (x - px), 1.4 * (y - py));
    const prev = heading[i - 1] || 0;
    heading.push(prev + wrap(angle - prev));
  }
  const finish = heading.at(-1) + wrap(-heading.at(-1));
  const turnIn = 0.14 + (0.265 * Math.abs(heading[0])) / PI;
  const turnOut = 0.16 + (0.28 * Math.abs(heading.at(-1) - finish)) / PI;
  const rate = mix(1.36, 1.64, smooth((length - 1.5) / 3.7));
  const ramp = 0.23;
  const moving = length / rate + ramp;
  const lead = turnIn * 0.64,
    duration = lead + moving + turnOut * 0.64;
  // Integral of a raised-cosine speed ramp in seconds.
  const rampArea = (t) => 0.5 * (t - (ramp * sin((PI * t) / ramp)) / PI);
  function sample(seconds) {
    const time = min(duration, max(0, seconds));
    const t = min(moving, max(0, time - lead));
    const left = moving - t;
    const d =
      t < ramp
        ? rate * rampArea(t)
        : left < ramp
          ? length - rate * rampArea(left)
          : rate * (t - ramp / 2);
    const [x, y] = position(d);
    const h = clamp(d / length) * 128;
    const i = min(127, Math.floor(h));
    const tangent = mix(heading[i], heading[i + 1], h - i);
    const yaw = mix(
      tangent * smooth(time / turnIn),
      finish,
      smooth(1 - (duration - time) / turnOut),
    );
    const walk = 0.5 - 0.5 * cos(PI * clamp(min(t, left) / ramp));
    return { x, y, height: heightAt(x, y), yaw, phase: d * tau, walk, wave: 0 };
  }
  return { duration, sample };
}
