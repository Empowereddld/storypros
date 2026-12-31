const { PI, cos, sin, min, max, acos } = Math;
const turn = 2 * PI;

// All four styles share the scalp and hair material with the other haircuts.
// Use the same indexed mesh for the little coloured ties, too.
export function braidedStyles({ style, lock, scalp, edge, V, rnd, base }) {
  const up = V(0, 1, 0);
  const front = V(0, 0, 1);
  const sides = [-1, 1];
  const gold = base.clone().set("#ffc53f");
  function tie(x, y, z, r, colour) {
    const band = [0, 0.94, 1, 1, 0.94, 0].map((width, i) => [
      x,
      y + (i - 2.5) * r * 0.16,
      z,
      width * r,
    ]);
    lock(band, 1.25, front, 1, 10, 14, colour);
  }

  // A flat plait swaps sides over and under its neighbours. A two-strand
  // twist wraps around its centre instead. Follow the curve's local axes
  // so each braid keeps its weave as it rounds the head.
  function weave(path, radius, cycles, twist = false, onHead = false) {
    const count = twist ? 2 : 3;
    const n = Math.ceil(Math.abs(cycles) * (twist ? 8 : 12));
    const locks = Array.from({ length: count }, () => []);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = path(t);
      const tangent = path(min(1, t + 0.001))
        .sub(path(max(0, t - 0.001)))
        .normalize();
      const side = tangent
        .clone()
        .cross(onHead ? p : front)
        .normalize();
      const normal = side.clone().cross(tangent);
      const r = radius * (1 - 0.22 * t * t) * min(1, (n - i) * 0.5, i * 0.5);
      for (let k = 0; k < count; k++) {
        const phase = turn * (t * cycles + k / count);
        const q = p
          .clone()
          .addScaledVector(side, r * (twist ? 0.43 : 0.57) * sin(phase))
          .addScaledVector(normal, r * (twist ? 0.43 * cos(phase) : 0.34 * sin(2 * phase)));
        locks[k].push([q.x, q.y, q.z, r * (twist ? 0.58 : 0.46)]);
      }
    }
    locks.forEach((strand, k) => lock(strand, 1.14 + 0.15 * k, front, 1, n, 8));
  }

  // Sweep out from a part, combing towards the nape for plaits and
  // following the side of the face into individual hanging locs.
  if (style === "braids" || style === "locs") {
    const plaits = style === "braids";
    for (const s of sides) {
      for (let j = 0; j < 14; j++) {
        const u = j / 13;
        const a = 3.15 * u - 0.943;
        const b = plaits ? 0.22 + 0.39 * u : -0.3 + 1.9 * u;
        const path = [];
        const r = (plaits ? 0.083 : 0.065) * (0.91 + 0.14 * rnd());
        const spread = plaits ? 0.015 : 0.04 + 0.028 * rnd();
        for (let i = 0; i <= 8; i++) {
          const t = i / 8;
          const f = t * PI * 0.5;
          const p = V(
            s * sin(f) * cos(b) + (plaits ? 0.08 : 0) * cos(f),
            cos(f) * cos(a),
            -cos(f) * sin(a) - sin(f) * sin(b),
          );
          p.normalize().multiplyScalar(0.551 + (spread + 0.016) * min(1, 5 * t));
          path.push([p.x, p.y, p.z, i ? r : 0.018]);
        }
        if (plaits) {
          path.push([s * 0.5, -0.14, -0.18, 0.001]);
        } else {
          const [, , z] = path[8];
          const x = s * (0.614 - 0.044 * cos(j * 1.86)) * cos(b);
          const y = -0.43 - 0.299 * rnd();
          const tipZ = z + 0.058 * sin(j * 1.9) + 0.055;
          path.push(
            [x * 1.05, -0.21, z, r],
            [x, y + 0.12, tipZ, r],
            [x, y, tipZ, r * 0.969],
            [x, y - 0.032, tipZ, 0.033],
            [x, y - 0.043, tipZ, 0.002],
          );
          if (j === 0 || j === 3 || j === 6) tie(x, y + 0.056, tipZ, r * 1.13, gold);
        }
        lock(path, 1.08 + rnd() * 0.29, up, 1, plaits ? 18 : 39, 10);
      }
      if (!plaits) continue;
      const tail = (t) =>
        V(
          s * (0.5 + 0.091 * sin(PI * t) - 0.05 * t),
          -0.065 - 0.678 * t,
          -0.185 + 0.367 * t * t * (3 - 2 * t),
        );
      weave(tail, 0.128, s * 2.23);
      const { x, y, z } = tail(0.96);
      tie(x, y, z, 0.1, base.clone().set("#ff679f"));
      for (const offset of [-1, 0, 1]) {
        lock(
          [
            [x, y, z, 0.024],
            [x + offset * 0.042, y - 0.072, z + 0.04, 0.048],
            [x + offset * 0.058 - s * 0.035, y - 0.158 + 0.023 * offset, z + 0.046, 0.002],
          ],
          1.25,
          front,
          1,
          10,
          8,
        );
      }
    }
  }

  if (style === "cornrows") {
    for (const s of sides) {
      for (let j = 0; j < 4; j++) {
        const b = (j + 0.5) * 0.346;
        const row = (t) => {
          const a = (3.17 + j * 0.145) * t - 0.997 - j * 0.101;
          const sweep = b + 0.055 * sin(t * turn);
          return V(
            s * 0.595 * sin(sweep),
            0.607 * cos(sweep) * cos(a),
            -0.585 * cos(sweep) * sin(a),
          );
        };
        weave(row, 0.078, s * (5 - j * 0.85), false, true);
        const root = row(0.94);
        const endX = 0.123 + 0.173 * j;
        const tail = (t) =>
          V(
            s * endX * t + root.x * (1 - t) + s * 0.028 * sin(t * PI),
            root.y * (1 - t) - t * (0.696 - 0.037 * j),
            root.z + 0.052 * t,
          );
        weave(tail, 0.066, s * 2.5);
        const { x, y, z } = tail(0.95);
        tie(x, y + 0.045, z, 0.063, gold);
        tie(x, y, z, 0.061, base.clone().set("#9466ec"));
      }
    }
  }

  if (style === "twists") {
    // Stagger the roots and vary each twist's direction and hanging length.
    for (const [layer, count] of [
      [0, 7],
      [1, 12],
      [2, 18],
    ]) {
      for (let i = 0; i < count; i++) {
        const a = (turn * (i + 0.41 * layer + rnd() * 0.15)) / count;
        const hairline = acos(edge(a) / 0.583);
        const start = hairline * (0.01 + layer * 0.26);
        const drop = 0.064 + rnd() * 0.085;
        const curl = 0.26 + 0.17 * rnd();
        const path = (t) => {
          const phi = start + (0.44 - layer * 0.054) * hairline * t;
          const p = scalp(a + curl * (1 - t), phi, 0.98 + 0.196 * sin(t * 2.34));
          p.y -= drop * t ** 3;
          return p;
        };
        weave(path, (0.092 + 0.021 * rnd()) * (1 - layer * 0.093), 2.33 + 0.63 * rnd(), true, true);
      }
    }
  }
}
