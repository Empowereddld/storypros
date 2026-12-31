import * as T from "three";
import { braidedStyles } from "./braidedStyles.js";
import { longStyles } from "./longStyles.js";

const { sin, cos, pow, PI, acos, sqrt, max, min } = Math;
const tau = PI * 2;
const V = (x, y, z) => new T.Vector3(x, y, z);

// Build one indexed surface for all the locks. UVs run along individual
// tresses, so the fine fibres turn naturally around each curl.
export function makeHair(look) {
  const model = new T.Group();
  model.name = "Hair";
  if (look.style === "bare") return model;
  const fade = look.style === "fade" || look.style === "highfade";
  const clip = fade || look.style === "buzz";
  const taper = clip && new T.Color(look.skin).lerp(new T.Color(look.hair), 0.27);
  const base = new T.Color(look.hair);
  const rich = base.clone().lerp(new T.Color(0xffcf9e), 0.01);
  const positions = [],
    colours = [],
    indices = [],
    uv = [];
  let seed = 13;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const vertex = (p, c, w, u, v) => {
    positions.push(p.x, p.y, p.z);
    colours.push(c.r * w, c.g * w, c.b * w);
    uv.push(u, v);
  };
  const ring = (off, count, inward = false) => {
    for (let j = 0; j < count; j++) {
      const a = off + j,
        b = a + count + 1;
      if (inward) indices.push(a, b, a + 1, b, b + 1, a + 1);
      else indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  };
  const waves = look.style === "waves",
    cropped = look.style === "curls",
    puffs = look.style === "puffs";
  // Variable hairline, with gently shaped temples, a nape and side part.
  function edge(t) {
    const f = max(0, cos(t));
    if (clip) return 0.028 + 0.266 * pow(f, 0.9) - 0.31 * max(0, -cos(t));
    return (
      0.026 +
      (cropped ? 0.292 : puffs ? 0.302 : 0.32) * pow(f, 1.4) -
      max(0, -cos(t)) * 0.393 -
      0.051 * Math.exp(-pow((f - 0.24) * 10, 2)) +
      0.012 * cos(t * 7 + 0.53)
    );
  }
  function scalp(t, p, scale = 1) {
    return V(0.574 * sin(t) * sin(p), 0.583 * cos(p), 0.561 * cos(t) * sin(p)).multiplyScalar(
      scale,
    );
  }
  const nx = 80,
    ny = 21;
  for (let i = 0; i <= ny; i++) {
    const f = i / ny;
    for (let j = 0; j <= nx; j++) {
      const t = (tau * j) / nx;
      const phi = acos(edge(t) / 0.583) * (0.001 + f * 0.999);
      const fall = pow(f, 12);
      const p = scalp(
        t,
        phi,
        1 - 0.011 * fall + (puffs ? 0.006 : 0.003) * sin(33 * t + phi * 2) * sin(phi),
      );
      if (i === ny) p.multiplyScalar(0.909);
      // A close cut transitions gradually from temples to crown.
      const tone = clip
        ? base.clone().lerp(taper, pow(f, fade ? 3 : 7) * (0.94 - 0.79 * max(0, cos(t))))
        : base;
      vertex(
        p,
        tone,
        (puffs || cropped ? 1 : 0.71) * (1 - 0.4 * fall + 0.081 * sin(t * 47)),
        t * 1.8,
        f,
      );
    }
    if (i) ring((i - 1) * (nx + 1), nx, true);
  }
  // Sweep a tapered irregular section along a smoothed spline, using a
  // projected frame to avoid discontinuities around bends.
  function lock(path, bright = 1, hint = V(0, 0, 1), depth = 1, n = 20, m = 12, tone = rich) {
    const spline = new T.CatmullRomCurve3(path.map(([x, y, z]) => V(x, y, z)));
    const phase = rnd() * tau,
      tex = rnd();
    let axis = hint;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        a = t * (path.length - 1);
      const k = min(path.length - 2, Math.floor(a)),
        f = a - k;
      const r = max(0.0002, path[k][3] * (1 - f) + path[k + 1][3] * f);
      const p = spline.getPoint(t),
        Tn = spline.getTangent(t);
      let B = Tn.clone().cross(axis);
      if (B.lengthSq() < 0.00005) B = Tn.clone().cross(V(0.72, 0.49, 0.49));
      B.normalize();
      axis = B.clone().cross(Tn).normalize();
      const off = positions.length / 3;
      const w = bright * (0.66 + 0.36 * min(1, t * 5, (1 - t) * 9));
      for (let j = 0; j <= m; j++) {
        const b = (tau * j) / m,
          lobe = cos(b * 4 + phase + t * 2.8);
        const len = r * (1 + 0.024 * lobe + 0.014 * cos(3 * b + phase - t * 1.7));
        const pos = p
          .clone()
          .addScaledVector(axis, cos(b) * len * depth)
          .addScaledVector(B, sin(b) * len);
        const light = w * (1 + 0.09 * lobe + 0.055 * sin(6 * b + t + phase) + 0.15 * cos(b));
        vertex(pos, tone, light, tex + j / m, t);
      }
      if (i) ring(off - m - 1, m);
    }
  }
  const tools = { style: look.style, lock, scalp, edge, V, rnd, base };
  longStyles(tools);
  braidedStyles(tools);
  if (look.style === "bob" || look.style === "fringe") {
    const bob = look.style === "bob";
    // Shape one continuous crown. The fibre direction follows the comb from
    // the crown down to the nape. Add subtle waves to the softly cut hem.
    const columns = 92,
      rows = 26;
    for (let i = 0; i <= rows; i++) {
      const f = i / rows;
      for (let j = 0; j <= columns; j++) {
        const t = (tau * j) / columns;
        const edgeY = edge(t) - 0.039;
        const p = acos(edgeY / 0.628) * f;
        const swept = t - 0.135 * sin(p * 2) + 0.016 * sin(t * 7) * sin(p);
        const silhouette = 0.601 + (0.009 * sin(11 * t + f * 3) + 0.005 * sin(19 * t + f)) * sin(p);
        const fall = pow(f, 10);
        const side = (silhouette + (bob ? 0.014 : 0.009)) * sin(p);
        const q = V(
          sin(swept) * side + 0.016 * (1 - f),
          (bob ? 0.556 : 0.575) * cos(p),
          cos(swept) * side - 0.013,
        );
        const distance = 1 - 0.088 * fall;
        q.multiplyScalar(distance);
        const light = 1.08 - 0.38 * fall + 0.095 * sin(16 * t + f) + 0.091 * cos(29 * t);
        vertex(q, rich, light, (3.75 * j) / columns, f * 0.57);
      }
      if (i) ring(positions.length / 3 - 2 * (columns + 1), columns, true);
    }
    if (bob) {
      // The inner layer curves around behind the neck. The outer layer
      // tucks behind the ears and swings forward towards the shoulders.
      for (let i = -13; i <= 13; i++) {
        const t = i * 0.119,
          side = sin(t),
          d = cos(t);
        const q = rnd(),
          y = -0.745 + 0.042 * d + 0.024 * sin(t * 11) - 0.034 * q;
        lock(
          [
            [side * 0.17, 0.53, -d * 0.163, 0.052],
            [side * 0.359, 0.368, -d * 0.359, 0.132],
            [side * 0.465, 0.148, -d * 0.464, 0.146],
            [side * 0.479, -0.108, -d * 0.472, 0.145],
            [side * 0.509, -0.467, -d * 0.456, 0.105],
            [side * 0.494, y + 0.063, -d * 0.447, 0.063],
            [side * 0.401, y, -d * 0.361, 0.007],
          ],
          0.6 + 0.16 * q,
          V(side, 0, -d),
          1,
          22,
          10,
          base,
        );
        lock(
          [
            [side * 0.154, 0.558, -d * 0.152, 0.061],
            [side * 0.336, 0.455, -d * 0.335, 0.104],
            [side * 0.479, 0.279, -d * 0.481, 0.117],
            [side * 0.544, 0.071, -d * 0.553, 0.096],
            [side * 0.555, -0.111, -d * 0.534, 0.085],
            [side * 0.574, -0.334, -d * 0.523, 0.084],
            [side * 0.588, -0.541, -d * 0.537, 0.085],
            [side * 0.57, y + 0.048, -d * 0.515, 0.073],
            [side * 0.516, y - 0.018, -d * 0.463, 0.026],
            [side * 0.488, y - 0.018, -d * 0.42, 0.001],
          ],
          0.943 + 0.268 * q,
          V(side, 0, -d),
          0.7,
          33,
          16,
        );
      }
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const u = i / 3,
            dx = s * (0.004 * sin(i * 2.3) + 0.044 * u);
          const z = 0.208 - 0.198 * u;
          const tuck = look.aids ? 0.224 : 0;
          lock(
            [
              [s * 0.329, 0.419, z, 0.046],
              [s * 0.485, 0.275, z, 0.091],
              [s * 0.521 + dx, 0.112, z - 0.44 * tuck, 0.103],
              [s * 0.552 + dx, -0.085, z - tuck, 0.078],
              [s * 0.545 + dx, -0.295, z + 0.016 - 0.6 * tuck, 0.083],
              [s * 0.538 + dx, -0.551, z + 0.071, 0.091],
              [s * 0.467 + dx, -0.705 + s * 0.019, z + 0.118, 0.061],
              [s * 0.382 + dx, -0.751 + 0.041 * rnd(), z + 0.138, 0.002],
            ],
            1.09 + 0.17 * rnd(),
            V(s * 0.75, 0, 1),
            0.79,
            36,
            15,
          );
        }
      }
    }
    // Smooth combed surface running from a little behind the crown to
    // the tips. The brow line flows with the part and is softly bevelled.
    const cols = 98,
      strips = 44;
    for (let j = 0; j <= strips; j++) {
      const v = j / strips;
      const f = Math.min(v / 0.934, 1);
      const tuck = v > 0.934 ? (v - 0.934) / 0.066 : 0;
      for (let i = 0; i <= cols; i++) {
        const u = (2 * i) / cols - 1,
          a = Math.abs(u);

        const bend = (bob ? 0.012 : 0.027) * sin(PI * f);
        const x = (bob ? 0.046 : 0.118) * (1 - f) + u * (0.354 + 0.112 * sin(f * PI * 0.54)) - bend;
        const flare = pow(a, 3);
        const swoop = bob
          ? -0.073 * flare + 0.012 * sin(4 * u + 0.65)
          : -0.077 * flare + 0.058 * sin(3.25 * u + 0.313) + 0.043 * u;
        const bottom = (bob ? 0.252 : 0.28) + swoop + 0.005 * sin(18 * u) + 0.004 * sin(32 * u);
        const y0 = 0.655 - 0.187 * u * u - (bob ? 0.044 : 0.085) * u * (1 - f);
        const start = Math.asin(bottom / y0);
        const theta = 2.017 * (1 - f) + start * f;
        const z0 = (bob ? 0.572 : 0.577) - 0.197 * u * u;
        const arc =
          sin(8 * u + f * 2.1) + 0.71 * sin(24 * u + f * 2.4) + 0.29 * cos(43 * u + 3 * f);
        const radius =
          1 + 0.004 * arc - 0.094 * pow(a, 6) - 0.121 * tuck * tuck - 0.174 * pow(1 - f, 8);
        const y = y0 * sin(theta) * radius - 0.013 * sin(tuck * PI) + 0.059 * tuck;
        const z = z0 * cos(theta) * radius;
        const shine =
          1.07 + 0.098 * arc + 0.072 * sin(u * 47 + f * 4) + 0.039 * sin(u * 96) - 0.33 * tuck;
        vertex(V(x, y, z), rich, shine, 1.04 * u, f);
      }
      if (j) ring(positions.length / 3 - 2 * (cols + 1), cols, true);
    }
    for (const s of [-1, 1]) {
      // Soft tapered temples, tucked into the main mass.
      for (let j = 0; j < 3; j++) {
        const f = j / 2;
        lock(
          [
            [s * 0.214, 0.468, 0.026, 0.031],
            [s * 0.335, 0.362, 0.107 + 0.141 * f, 0.105],
            [s * 0.437, 0.255, 0.164 + 0.119 * f, 0.114],
            [s * 0.47, 0.141, 0.181 + 0.136 * f, 0.091],
            [s * 0.498, 0.041, 0.145 + 0.136 * f, 0.032],
            [s * 0.481, 0.012, 0.138 + 0.136 * f, 0.002],
          ],
          0.97 + 0.211 * f,
          V(s, 0.1, 0.57),
          0.82,
          26,
          13,
        );
      }
    }
    if (!bob) {
      lock(
        [
          [0.165, 0.524, 0.166, 0.016],
          [0.061, 0.524, 0.274, 0.066],
          [-0.058, 0.473, 0.36, 0.077],
          [-0.189, 0.32, 0.455, 0.069],
          [-0.31, 0.23, 0.448, 0.047],
          [-0.414, 0.188, 0.385, 0.004],
        ],
        1.16,
        V(0, 0.533, 1),
        0.681,
        29,
        15,
      );
      lock(
        [
          [0.14, 0.501, 0.18, 0.013],
          [0.215, 0.465, 0.29, 0.089],
          [0.334, 0.364, 0.339, 0.099],
          [0.381, 0.269, 0.372, 0.075],
          [0.461, 0.165, 0.334, 0.047],
          [0.467, 0.129, 0.286, 0.003],
        ],
        1.02,
        V(0.55, 0.44, 1),
        0.81,
        25,
        12,
      );
    }
    if (bob) {
      // Lavender flower clip above the temple. Each petal has a lifted edge.
      const lavender = new T.Color(0xcdabff);
      const gold = new T.Color(0xffdc67);
      const N = V(0.785, 0.33, 0.591).normalize();
      const X = V(0, 1, 0).cross(N).normalize();
      const Y = N.clone().cross(X);
      const origin = V(0.489, 0.206, 0.409);
      for (let i = 0; i < 5; i++) {
        const t = (tau * i) / 5 + 0.187;
        const D = X.clone().multiplyScalar(cos(t)).addScaledVector(Y, sin(t));
        const pts = [
          [0.008, 0.004, 0.019],
          [0.041, 0.012, 0.038],
          [0.067, 0.017, 0.036],
          [0.083, 0.021, 0.025],
          [0.09, 0.023, 0.001],
        ];
        lock(
          pts.map(([r, y, d]) => {
            const pos = origin.clone().addScaledVector(D, r).addScaledVector(N, y);
            return [pos.x, pos.y, pos.z, d];
          }),
          1.31,
          N,
          0.52,
          12,
          12,
          lavender,
        );
      }
      lock(
        [
          [0.466, 0.196, 0.392, 0.008],
          [0.49, 0.209, 0.407, 0.032],
          [0.517, 0.217, 0.429, 0.03],
          [0.525, 0.222, 0.442, 0.001],
        ],
        1.22,
        X,
        1,
        12,
        12,
        gold,
      );
    } else {
      // Combed arc across the top.
      for (let i = -8; i <= 8; i++) {
        const t = i * 0.18;
        const side = sin(t),
          d = cos(t);
        lock(
          [
            [0.06, 0.534, 0.103, 0.012],
            [0.05 + side * 0.138, 0.553, -d * 0.086, 0.061],
            [side * 0.336, 0.448, -d * 0.325, 0.089],
            [side * 0.474, 0.295, -d * 0.473, 0.094],
            [side * 0.524, 0.112, -d * 0.501, 0.077],
            [side * 0.508, -0.063 * d, -d * 0.495, 0.061],
            [side * 0.429, -0.21 * d, -d * 0.403, 0.027],
          ],
          1.041 + 0.2 * rnd(),
          V(side, 0, -d),
          0.69,
          24,
          13,
        );
      }
      // Neat temple tapers and a few feathery edges on the short cut.
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const f = i / 4;
          lock(
            [
              [s * 0.245, 0.482, 0.189 - 0.224 * f, 0.021],
              [s * 0.356, 0.368, 0.261 - 0.38 * f, 0.095],
              [s * 0.47, 0.254, 0.228 - 0.38 * f, 0.104],
              [s * 0.526, 0.166, 0.194 - 0.329 * f, 0.078],
              [s * 0.542, 0.079, 0.137 - 0.263 * f, 0.059],
              [s * 0.515, -0.026 + 0.061 * f, 0.113 - 0.212 * f, 0.001],
            ],
            1 + 0.29 * rnd(),
            V(s, 0.16, 0.258),
            0.812,
            24,
            13,
          );
        }
      }
    }
  }
  if (waves) {
    // Back and undersides, with deeper shadows closer to the neck.
    for (let i = -6; i <= 6; i++) {
      const t = i * 0.226;
      const u = sin(t),
        v = cos(t),
        side = Math.abs(u),
        offset = rnd() * 0.074;
      const y = -0.87 + 0.065 * side - offset;
      lock(
        [
          [0.29 * u, 0.437, -0.29 * v, 0.031],
          [0.47 * u, 0.252, -0.46 * v, 0.115],
          [0.517 * u, -0.016, -0.493 * v, 0.15],
          [0.543 * u, -0.227, -0.5 * v, 0.161],
          [0.61 * u, -0.44, -0.382 * v, 0.17],
          [0.571 * u, -0.628, -0.33 * v - 0.057, 0.165],
          [0.58 * u, y + 0.096, -0.367 * v - 0.085, 0.118],
          [0.65 * u, y + 0.023, -0.389 * v - 0.072, 0.054],
          [0.704 * u, y + 0.04, -0.455 * v - 0.07, 0],
        ],
        0.53 + 0.2 * rnd(),
        V(u, 0, -v),
        1,
        23,
        10,
        base,
      );
    }
    // Cascading waves. The tips on the outside curl up to catch the light.
    for (let i = -8; i <= 8; i++) {
      const t = i * 0.177,
        u = sin(t),
        v = cos(t),
        l = rnd() * 0.085;
      const d = sin(t * 5 + 0.8) * 0.085,
        y = -0.89 + 0.097 * pow(Math.abs(u), 5) + l;
      lock(
        [
          [0.11 * u, 0.503, -0.15 * v, 0.023],
          [0.255 * u, 0.51, -0.233 * v, 0.116],
          [0.459 * u, 0.324, -0.458 * v, 0.119],
          [0.551 * u, 0.077 + d * 0.33, -0.53 * v, 0.133],
          [0.562 * u + 0.045 * sin(t * 3), -0.117 + d, -0.55 * v, 0.135],
          [0.61 * u + 0.049 * cos(t * 5), -0.307 + d, -0.568 * v, 0.142],
          [0.606 * u + 0.063 * cos(t * 4), -0.458 + d, -0.519 * v, 0.14],
          [0.555 * u + 0.043 * cos(t * 6), -0.623 + d * 0.55, -0.449 * v, 0.161],
          [0.614 * u, y + 0.079, -0.524 * v, 0.125],
          [0.683 * u + 0.016 * cos(t * 9), y + 0.007, -0.614 * v, 0.057],
          [0.729 * u + 0.022 * cos(t * 7), y + 0.091, -0.656 * v, 0.001],
        ],
        0.94 + 0.32 * rnd(),
        V(u, 0, -v),
        1,
        35,
        16,
      );
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const q = i * 0.044,
          R = look.aids ? 0.196 : 0.145;
        lock(
          [
            [s * 0.41, 0.3, 0.065 + q, 0.043],
            [s * 0.536, 0.119, 0.05 + q - R * 0.8, 0.097],
            [s * 0.565, -0.047, 0.024 + q - R, 0.096],
            [s * (0.573 + q), -0.168, 0.011 + q - R, 0.093],
            [s * (0.629 + q), -0.315, 0.013 + q - R * 0.7, 0.093],
            [s * (0.541 + q), -0.496, 0.045 + q - R * 0.24, 0.115],
            [s * (0.515 + q), -0.631, 0.066 + q, 0.11],
            [s * (0.57 + q), -0.766 + q, 0.072 + q, 0.087],
            [s * (0.691 + q), -0.757 + q, 0.069 + q, 0.043],
            [s * (0.736 + q), -0.65 + q, 0.056 + q, 0],
          ],
          0.775 + i * 0.15,
          V(0.06 * s, 0, 1),
          0.78,
          34,
          17,
        );
      }
    }
  }
  if (waves || look.style === "side") {
    // Two banks of curved bangs, flowing out of an asymmetric part.
    const front = waves ? 0 : 0.028;
    const arch = waves ? 0.048 : 0.012;
    for (let j = 0; j < 6; j++) {
      const u = j / 5;
      const z = 0.442 - 0.537 * u,
        D = 0.068 * sin(u * PI);
      lock(
        [
          [0.157, 0.326 + 0.202 * u, z - 0.131, 0.009],
          [0.113, 0.458 + 0.052 * u + D * 0.38, z - 0.037, 0.092],
          [-0.068, 0.494 + 0.016 * u + D * 0.48, z - 0.017, 0.129],
          [-0.234, 0.387 + front + 0.043 * u + D * 0.48, z - 0.012, 0.131],
          [-0.335, 0.248 + front + 0.147 * u, z - 0.004, 0.101],
          [-0.43, 0.155 + front + 0.142 * u, z - 0.037, 0.086 + u * 0.052],
          [-0.513, 0.095 + front + 0.121 * u, z - 0.103, 0.076 + u * 0.025],
          [-0.61 + 0.073 * u, 0.073 + front + 0.05 * u, z - 0.172, 0.044],
          [-0.658 + 0.195 * u, 0.079 + front + 0.032 * u + arch, z - 0.242, 0.001],
        ],
        1.32 - 0.071 * j,
        V(0, 0.45, 1),
        0.84,
        41,
        24,
      );
      lock(
        [
          [0.135, 0.319 + 0.182 * u, z - 0.141, 0.013],
          [0.203, 0.391 + 0.094 * u, z - 0.047, 0.082],
          [0.309, 0.344 + 0.102 * u, z - 0.064, 0.099],
          [0.386, 0.231 + 0.105 * u, z - 0.086, 0.085 + u * 0.047],
          [0.469, 0.114 + 0.067 * u, z - 0.136, 0.08 + 0.042 * u],
          [0.537, 0.054 + 0.051 * u, z - 0.194, 0.064],
          [0.564, 0.022 + 0.058 * u, z - 0.247, 0.013],
        ],
        1.167 - 0.042 * j,
        V(0, 0.37, 1),
        0.85,
        28,
        18,
      );
    }
    // Subtle directional streaks on the crown and sides.
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const u = i / 3;
        lock(
          [
            [s * 0.36, 0.324 + 0.108 * u, 0.287 - 0.177 * u, 0.008],
            [s * 0.485, 0.24 + 0.104 * u, 0.209 - 0.165 * u, 0.058],
            [s * 0.556, 0.133 + 0.121 * u, 0.116 - 0.19 * u, 0.059],
            [s * 0.578, 0.075 + 0.118 * u, -0.05 - 0.217 * u, 0.051],
            [s * 0.395, 0.042 + 0.097 * u, -0.228 - 0.146 * u, 0.003],
          ],
          1.15 - 0.036 * i,
          V(s, 0, 0),
          0.72,
          27,
          12,
        );
      }
    }
    // Highlighted leading edge sweeps back to the part.
    lock(
      [
        [0.155, 0.359, 0.408, 0.005],
        [0.094, 0.468, 0.486, 0.037],
        [-0.059, 0.462, 0.508, 0.05],
        [-0.182, 0.387, 0.506, 0.046],
        [-0.315, 0.236, 0.475, 0.019],
        [-0.391, 0.181, 0.421, 0.001],
      ],
      1.41,
      V(0, 0, 1),
      0.55,
      28,
      14,
    );
    if (waves && !look.aids) {
      for (const s of [-1, 1]) {
        lock(
          [
            [s * 0.392, 0.273, 0.194, 0.022],
            [s * 0.522, 0.136, 0.151, 0.064],
            [s * 0.604, 0.018, 0.077, 0.069],
            [s * 0.647, -0.06, 0.045, 0.041],
            [s * 0.668, -0.185, -0.029, 0.001],
          ],
          1.2,
          V(0.5 * s, 0, 1),
          1,
          16,
          12,
        );
      }
    } else if (!waves) {
      for (const s of [-1, 1])
        for (let j = 0; j < 4; j++) {
          const u = j / 4;
          lock(
            [
              [s * 0.266, 0.357, 0.235 - 0.428 * u, 0.062],
              [s * 0.424, 0.267, 0.188 - 0.488 * u, 0.112],
              [s * 0.529, 0.171, 0.132 - 0.46 * u, 0.083],
              [s * 0.536, 0.073, 0.074 - 0.42 * u, 0.054],
              [s * 0.499, -0.057, 0.063 - 0.43 * u, 0.003],
            ],
            0.95 + 0.31 * u,
            V(s, 0, 0),
            1,
            18,
            10,
          );
        }
    }
  }
  // Seeded coils, not instanced spheres. Each tapered corkscrew follows
  // the underlying head surface and turns slightly differently.
  function coil(p, normal, r, bright, count, m) {
    const axis = normal
      .clone()
      .cross(V(0.2, 0.7, 0.1))
      .normalize();
    const other = axis.clone().cross(normal).normalize();
    const start = rnd() * tau,
      turn = tau * (1.02 + rnd() * 0.34);
    const path = [];
    for (let k = 0; k <= 10; k++) {
      const f = k / 10,
        t = start + turn * f;
      const a = p
        .clone()
        .addScaledVector(axis, cos(t) * r * 0.58)
        .addScaledVector(other, sin(t) * r * 0.56)
        .addScaledVector(normal, r * (1.15 * sin(f * PI) - 0.42));
      const radius = r * (0.34 + 0.205 * sin(f * PI));
      path.push([a.x, a.y, a.z, radius]);
    }
    lock(path, bright, normal, 1.03, count, m);
  }
  if (look.style === "buzz") {
    // Small tufts break up the highlight of the very short, even cut.
    for (let j = 0; j < 29; j++) {
      const n = Math.ceil((j + 1) * 2.8);
      for (let i = 0; i < n; i++) {
        const t = (tau * (i + 0.45 * (j % 2) + 0.24 * rnd())) / n;
        const p = ((j + 0.5) / 29) * acos(edge(t) / 0.583);
        const point = scalp(t, p);
        const tip = point.clone().multiplyScalar(1.02 + 0.016 * rnd());
        lock(
          [
            [point.x, point.y - 0.002, point.z, 0.011],
            [tip.x, tip.y, tip.z, 0.002],
          ],
          0.73 + 0.85 * rnd(),
          V(0, 0, 1),
          1,
          2,
          4,
        );
      }
    }
  }
  if (look.style === "fade") {
    // Low ridges ripple across the crown and wrap down behind the ears.
    for (let k = 0; k < 9; k++) {
      const sweep = [];
      for (let i = 0; i <= 18; i++) {
        const t = (i / 18 - 0.5) * 3.05;
        const p = 0.84 - k * 0.181 + 0.054 * sin(6 * t + k * 0.5);
        sweep.push([
          0.584 * sin(t),
          0.611 * cos(p) * cos(t),
          0.58 * sin(p) * cos(t),
          0.062 * pow(cos(t), 1.1),
        ]);
      }
      lock(sweep, 1.1, V(0, cos(0.84 - k * 0.181), sin(0.84 - k * 0.181)), 0.82, 40, 10);
    }
    // An angled line parts the hair just above the temple.
    lock(
      [
        [0.303, 0.23, 0.424, 0.001],
        [0.339, 0.325, 0.36, 0.014],
        [0.373, 0.409, 0.261, 0.014],
        [0.41, 0.463, 0.17, 0.01],
        [0.418, 0.47, 0.055, 0.001],
      ],
      1.12,
      V(0, 0, 1),
      1,
      16,
      8,
      taper,
    );
  }
  if (look.style === "highfade") {
    // Round the corners of the flat top. Short, dense coils soften the outline.
    const profile = [
      [0.17, 0.424],
      [0.32, 0.52],
      [0.61, 0.517],
      [0.68, 0.497],
      [0.72, 0.43],
      [0.72, 0.23],
      [0.72, 0],
    ];
    for (const [i, [y, radius]] of profile.entries()) {
      for (let j = 0; j <= nx; j++) {
        const t = (tau * j) / nx,
          r = radius * (1 + 0.008 * sin(12 * t));
        vertex(V(r * sin(t), y, r * cos(t)), rich, 0.94 + 0.16 * sin(t * 20), t * 2, i / 6);
      }
      if (i) ring(positions.length / 3 - 2 * (nx + 1), nx);
    }
    for (let k = 0; k < 7; k++) {
      const r = [0.482, 0.509, 0.51, 0.48, 0.39, 0.246, 0.1][k];
      const count = Math.round(69 * r);
      for (let j = 0; j < count; j++) {
        const t = (tau * (j + 0.36 * k)) / count;
        const y = [0.338, 0.446, 0.557, 0.663, 0.719, 0.719, 0.719][k] + 0.021 * rnd();
        const N = V(sin(t), k > 3 ? 10 : k === 3 ? 0.65 : 0.02, cos(t)).normalize();
        coil(V(r * sin(t), y, r * cos(t)), N, 0.062 + 0.017 * rnd(), 1.12 + 0.23 * rnd(), 14, 7);
      }
    }
  }
  if (look.style === "ringlets") {
    // Overlapping loose whorls around the temples and the back of the head.
    // Each lock emerges from the scalp, crests, and sweeps under its neighbour.
    for (let k = 0; k < 5; k++) {
      const count = [5, 10, 13, 16, 20][k];
      for (let i = 0; i < count; i++) {
        const t = (tau * (i + 0.41 * k + 0.16 * rnd())) / count;
        const front = cos(t),
          extent = acos(edge(t) / 0.583);
        if (front > 0.34 && k >= 3) continue;
        const angle = extent * (0.159 + 0.185 * k) + 0.046 * sin(i * 3.79);
        const origin = scalp(t, angle, 0.982);
        const N = origin.clone().normalize();
        const side = V(cos(t), 0, -sin(t));
        const upwards = N.clone().cross(side).normalize();
        const turn = 2.2 * (rnd() - 0.45);
        side.applyAxisAngle(N, turn);
        upwards.applyAxisAngle(N, turn);
        const root = (k === 4 ? 0.091 : 0.111) * (0.875 + 0.282 * rnd());
        const path = [];
        for (let h = 0; h < 10; h++) {
          const f = h / 9;
          const a = f * tau * (0.957 + 0.05 * k) - 0.89;
          const radius = 1.15 - f * 0.56;
          const point = origin
            .clone()
            .addScaledVector(side, root * (cos(a) * radius - 0.49 + 0.88 * f))
            .addScaledVector(upwards, root * (sin(a) * radius - 0.43 + 0.88 * f))
            .addScaledVector(N, root * (1.57 * sin(0.798 * PI * f) - 0.194));
          const rad = root * (0.016 + 0.779 * pow(sin(PI * f), 0.6));
          path.push([point.x, point.y, point.z, rad]);
        }
        lock(path, 1.02 + 0.32 * rnd(), N, 1, 25, 13);
      }
    }
    // The brushed-back crest swoops towards one side with small lifted tips.
    for (let j = 0; j < 4; j++) {
      const f = j / 3,
        z = 0.467 - 0.327 * f;
      lock(
        [
          [0.126, 0.314 + 0.11 * f, z - 0.143, 0.026],
          [0.101, 0.438 + 0.047 * f, z - 0.021, 0.127],
          [-0.069, 0.481 + 0.056 * f, z + 0.031, 0.128],
          [-0.203, 0.375 + 0.117 * f, z + 0.054, 0.115],
          [-0.278, 0.279 + 0.136 * f, z + 0.033, 0.096],
          [-0.417, 0.238 + 0.078 * f, z + 0.019, 0.092],
          [-0.493, 0.31 + 0.077 * f, z - 0.006, 0.058],
          [-0.483, 0.389 + 0.047 * f, z - 0.044, 0],
        ],
        1.24 - 0.066 * j,
        V(0.011, 0.263, 1),
        0.92,
        31,
        16,
      );
      lock(
        [
          [0.109, 0.353 + 0.054 * f, z - 0.074, 0.026],
          [0.193, 0.447 + 0.063 * f, z - 0.006, 0.092],
          [0.344, 0.391 + 0.074 * f, z - 0.023, 0.117],
          [0.402, 0.241 + 0.107 * f, z - 0.062, 0.125],
          [0.504, 0.209 + 0.076 * f, z - 0.126, 0.091],
          [0.572, 0.231 + 0.033 * f, z - 0.171, 0.049],
          [0.571, 0.279 + 0.094 * f, z - 0.213, 0],
        ],
        1.21 - 0.051 * j,
        V(0.1, 0.18, 1),
        1,
        29,
        16,
      );
    }
    for (const s of [-1, 1]) {
      lock(
        [
          [s * 0.213, 0.313, 0.268, 0.047],
          [s * 0.371, 0.304, 0.281, 0.113],
          [s * 0.433, 0.166, 0.279, 0.095],
          [s * 0.535, 0.089, 0.238, 0.072],
          [s * 0.617, 0.105, 0.172, 0.046],
          [s * 0.633, 0.176, 0.149, 0.002],
        ],
        1.034,
        V(0, 0.02, 1),
        0.9,
        24,
        15,
      );
      lock(
        [
          [s * 0.324, 0.223, 0.253, 0.041],
          [s * 0.435, 0.12, 0.201, 0.087],
          [s * 0.481, 0.054, 0.188, 0.055],
          [s * 0.509, -0.026, 0.123, 0.006],
        ],
        1.021,
        V(0, 0.02, 1),
        1,
        19,
        12,
      );
    }
    lock(
      [
        [0.117, 0.341, 0.341, 0.018],
        [0.091, 0.512, 0.447, 0.095],
        [-0.053, 0.581, 0.444, 0.114],
        [-0.168, 0.557, 0.444, 0.103],
        [-0.261, 0.548, 0.433, 0.078],
        [-0.348, 0.601, 0.394, 0.04],
        [-0.348, 0.676, 0.38, 0.002],
      ],
      1.011,
      V(0.1, 0.23, 1),
      1,
      24,
      13,
    );
  }
  if (cropped) {
    for (let k = 0; k < 9; k++) {
      const count = [1, 7, 13, 18, 21, 25, 28, 32, 35][k];
      for (let i = 0; i < count; i++) {
        const t = (tau * (i + 0.28 * k + 0.17 * rnd())) / count;
        const p = (k * (1.189 - 0.195 * max(cos(t), 0))) / 8 + 0.03 * rnd();
        const c = scalp(t, p, 1.0);
        const r = (0.076 + 0.017 * rnd()) * (1.24 - 0.7 * pow(k / 8, 4));
        coil(c, c.clone().normalize(), r, 1.01 + 0.34 * rnd(), 17, 8);
      }
    }
  }
  if (puffs) {
    const gold = new T.Color(0xffb818);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 11; j++) {
        const f = j / 10;
        const a = PI * (f - 0.48);
        lock(
          [
            [s * 0.003, 0.349 + 0.177 * cos(a), -0.42 * sin(a), 0.013],
            [s * 0.155, 0.339 + 0.165 * cos(a), -0.407 * sin(a), 0.058],
            [s * 0.31, 0.326 + 0.119 * cos(a), -0.349 * sin(a), 0.063],
            [s * 0.43, 0.306 + 0.08 * cos(a), -0.264 * sin(a), 0.039],
            [s * 0.498, 0.278 + 0.045 * cos(a), -0.206 * sin(a), 0.001],
          ],
          1.12 + 0.17 * rnd(),
          V(0, 1, 0),
          1,
          19,
          12,
        );
      }
      const centre = V(s * 0.522, 0.407, -0.103);
      const count = 77;
      // stagger the coils over a spherical core
      for (let i = 0; i < count; i++) {
        const u = 1 - (2 * (i + 0.5)) / count;
        const a = i * 2.39996;
        const normal = V(cos(a) * sqrt(1 - u * u), u, sin(a) * sqrt(1 - u * u));
        const p = centre.clone().addScaledVector(normal, 0.219);
        coil(p, normal, 0.059 + 0.026 * rnd(), 0.93 + 0.38 * rnd(), 16, 8);
      }
      const axis = V(s, 0.722, -0.15).normalize(),
        A = V(0, 0, 1).cross(axis).normalize(),
        B = axis.clone().cross(A);
      const pos = axis.clone().multiplyScalar(0.548);
      const path = [];
      for (let k = 0; k <= 24; k++) {
        const t = (k * tau) / 24;
        const q = pos
          .clone()
          .addScaledVector(A, 0.224 * cos(t))
          .addScaledVector(B, 0.224 * sin(t));
        path.push([q.x, q.y, q.z, 0.042]);
      }
      lock(path, 1, axis, 1, 36, 10, gold);
    }
  }

  const geo = new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const size = 256,
    pix = new Uint8Array(size * size * 4);
  const streaks = Array.from({ length: size }, () => rnd());
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const h = streaks[i],
        u = (i * tau) / size,
        v = j / size;
      const f =
        0.804 +
        0.44 * (h - 0.5) +
        0.187 * cos(u * 18 + 0.8 * sin(v * 5 + u * 3)) +
        0.108 * cos(34 * u - 3 * v) +
        0.129 * sin(v * 14 + h);
      const c = min(255, f * 255),
        idx = 4 * (j * size + i);
      pix[idx] = pix[idx + 1] = pix[idx + 2] = c;
      pix[idx + 3] = 255;
    }
  const tex = new T.DataTexture(pix, size, size);
  tex.wrapS = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  const mat = new T.MeshStandardMaterial({
    map: tex,
    vertexColors: true,
    roughness: 0.526,
    metalness: 0.024,
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.name = "Sculpted locks";
  model.add(mesh);
  return model;
}
