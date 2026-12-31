const { PI, sin, cos } = Math;

// Use the same swept locks, seeded colour variation and single hair mesh as
// the shorter cuts. The temple pieces sweep back above the ears and hearing aids.
export function longStyles({ style, lock, V, rnd, base }) {
  if (style !== "long" && style !== "bun" && style !== "ponytail") return;
  const loose = style === "long";
  const pony = style === "ponytail";
  const part = pony ? 0.135 : 0;

  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const u = i / 9;
      // The part runs from the forehead to the crown. Sweep the locks away
      // from it in two banks, narrowing their ends just behind the ears.
      const z = 0.444 - 0.702 * u;
      const arc = Math.sqrt(1 - (z / 0.636) ** 2);
      const x = side * arc;
      const y = arc * (loose ? 0.558 : 0.531);
      const p = part * (1 - u);
      const drop = pony && side < 0 ? 0.024 * (1 - u) : 0;
      lock(
        [
          [p - side * 0.027, y - 0.039, z * 0.945, 0.008],
          [p + x * 0.092, y - 0.005, z, 0.088],
          [p * 0.54 + x * 0.32, y * 0.8 - drop, z, 0.103],
          [x * 0.478, y * (0.58 + 0.11 * u) - drop, z * 0.91, 0.093],
          [x * 0.533, y * (0.364 + 0.07 * u), z * 0.76, 0.084],
          [x * 0.54, y * 0.169, z * 0.61, 0.043],
          [x * 0.474, y * 0.04, z * 0.44, 0.001],
        ],
        1.01 + 0.23 * rnd(),
        V(0, 0.78, z * 2),
        0.84,
        24,
        12,
      );
    }
  }

  if (loose) {
    // A curtain of hair wraps around the nape, widening gently below the
    // ears. An inner layer keeps the ends full in the three-quarter view.
    for (let i = -12; i <= 12; i++) {
      const a = (i / 12) * 1.425;
      const x = sin(a);
      const z = -cos(a);
      const hem = -1.136 - 0.095 * cos(a) + 0.047 * rnd();
      const radial = V(x, 0, z);
      lock(
        [
          [0.194 * x, 0.419, 0.203 * z, 0.011],
          [0.42 * x, 0.191, 0.42 * z, 0.138],
          [0.457 * x, -0.246, 0.409 * z - 0.054, 0.144],
          [0.509 * x, -0.726, 0.319 * z - 0.204, 0.154],
          [0.476 * x, hem + 0.118, 0.276 * z - 0.231, 0.085],
          [0.403 * x, hem, 0.263 * z - 0.244, 0.002],
        ],
        0.71,
        radial,
        0.89,
        19,
        9,
        base,
      );
      lock(
        [
          [0.128 * x, 0.513, 0.138 * z, 0.046],
          [0.367 * x, 0.429, 0.37 * z, 0.088],
          [0.51 * x, 0.245, 0.52 * z, 0.109],
          [0.551 * x, 0.035, 0.553 * z - 0.015, 0.097],
          [0.551 * x, -0.182, 0.541 * z - 0.053, 0.102],
          [0.614 * x, -0.592, 0.53 * z - 0.078, 0.097],
          [0.627 * x, hem + 0.152, 0.444 * z - 0.105, 0.089],
          [0.581 * x, hem, 0.407 * z - 0.136, 0.054],
          [0.522 * x, hem - 0.046 * rnd(), 0.401 * z - 0.157, 0.002],
        ],
        0.93 + 0.23 * rnd(),
        radial,
        0.73,
        30,
        12,
      );
    }
    return;
  }

  // Spiral a loop of hair into a high bun, or sweep a high side ponytail
  // into a turned-up tip. The tie is perpendicular to the gathered hair.
  const axis = pony ? V(0.644, 0.74, -0.194).normalize() : V(0, 1, 0);
  const centre = pony ? V(0.392, 0.478, -0.138) : V(0, 0.566, -0.136);
  const lateral = axis
    .clone()
    .cross(V(0, 0, 1))
    .normalize();
  const depth = lateral.clone().cross(axis);
  // Carry fine pulled-back ridges from above the ears to the hair tie.
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 15; i++) {
      const angle = (i * PI) / 30;
      const start = V(side * cos(angle), 0.123 - 0.672 * sin(angle), -sin(angle));
      const path = [];
      for (let k = 0; k <= 8; k++) {
        const u = k / 8;
        const q = start
          .clone()
          .lerp(centre, u)
          .normalize()
          .multiplyScalar(0.562 + 0.011 * sin(u * PI));
        path.push([q.x, q.y, q.z, 0.005 + 0.058 * sin(u * PI)]);
      }
      lock(path, 0.95 + 0.19 * rnd(), start, 0.63, 20, 10);
    }
  }

  const tie = [];
  for (let i = 0; i <= 32; i++) {
    const a = (2 * PI * i) / 32;
    const p = centre
      .clone()
      .addScaledVector(lateral, 0.155 * cos(a))
      .addScaledVector(depth, 0.155 * sin(a));
    tie.push([p.x, p.y, p.z, 0.039 + 0.004 * cos(8 * a)]);
  }
  lock(tie, 1, axis, 1, 48, 10, base.clone().set(pony ? 0xff638c : 0xffb818));

  for (let i = 0; i < 15; i++) {
    const a = (2 * PI * i) / 15;
    if (!pony) {
      const wrap = (r, y, turn, width) => [r * cos(a + turn), y, -0.136 + r * sin(a + turn), width];
      lock(
        [
          wrap(0.042, 0.443, 0, 0.011),
          wrap(0.082, 0.558, 0.23, 0.057),
          wrap(0.173, 0.638, 0.63, 0.081),
          wrap(0.196, 0.725, 0.99, 0.08),
          wrap(0.135, 0.789, 1.42, 0.082),
          wrap(0.044, 0.797, 1.94, 0.063),
          wrap(0.01, 0.74, 2.31, 0.002),
        ],
        0.98 + 0.28 * rnd(),
        V(0, 1, 0),
        0.94,
        28,
        12,
      );
    } else {
      const x = cos(a);
      const z = sin(a);
      const reach = 0.047 + 0.012 * z + 0.004 * rnd();
      lock(
        [
          [0.289, 0.376, -0.115, 0.035],
          [0.392 + 0.049 * x, 0.478 - 0.047 * x, -0.138 + 0.069 * z, 0.065],
          [0.559, 0.61 - 0.092 * x, -0.221 + 0.102 * z, 0.081],
          [0.702 - 0.091 * x, 0.523 - 0.069 * x, -0.291 + 0.109 * z, 0.095],
          [0.741 - 0.115 * x, 0.287, -0.327 + 0.119 * z, 0.097],
          [0.692 - 0.101 * x, 0.044, -0.339 + 0.11 * z, 0.081],
          [0.705 - 0.086 * x, -0.174, -0.272 + 0.077 * z, 0.068],
          [0.811 - 0.054 * x, -0.292 - 0.082 * x, -0.211 + 0.064 * z, 0.048],
          [0.87 + reach + 0.031 * x, -0.172 - 0.052 * x - reach, -0.191 + 0.019 * z, 0.001],
        ],
        0.94 + 0.31 * rnd(),
        depth,
        1,
        36,
        12,
      );
    }
  }
}
