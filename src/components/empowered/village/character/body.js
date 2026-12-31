import { shirtColour, shoeColour } from "./wardrobe.js";
import * as T from "three";
import { shopArm } from "./shopMoves.js";

const { sin, cos, PI, sqrt, acos, atan2, max, min } = Math;
const tau = 2 * PI;
function joint(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

// Y-up rings for hems, sculpted silhouettes and ridges. Join the faces across
// 360 degrees so that no vertical seam appears when the player turns around.
function rings(rows, n = 32, shape = null) {
  const pos = [],
    ix = [];
  rows.forEach(([y, rx, rz = rx, cx = 0, cz = 0], j) => {
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n,
        x = rx * sin(a),
        z = rz * cos(a);
      pos.push(...(shape ? shape(x, y, z, a, j) : [x, y, z]));
      pos[pos.length - 3] += cx;
      pos[pos.length - 1] += cz;
      if (j > 0) {
        const u = (j - 1) * n + i,
          v = (j - 1) * n + ((i + 1) % n);
        ix.push(u, v, u + n, v, v + n, u + n);
      }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

// Batch geometry within rigid joints. Ambient contact shadows stay in the
// fabric colours even at tiny scales where shadow maps would flicker.
function part(node, mat) {
  const p = [],
    ns = [],
    cs = [],
    ix = [];
  function add(g, hex, shade) {
    const { position: v, normal: n } = g.attributes,
      off = p.length / 3,
      c = new T.Color(hex);
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i),
        y = v.getY(i),
        z = v.getZ(i);
      p.push(x, y, z);
      ns.push(n.getX(i), n.getY(i), n.getZ(i));
      const s = shade ? shade(x, y, z, i) : 1;
      cs.push(c.r * s, c.g * s, c.b * s);
    }
    for (const index of g.index.array) ix.push(index + off);
    g.dispose();
  }
  function sphere(x, y, z, a, b, d, c) {
    add(new T.SphereGeometry(1, 18, 12).scale(a, b, d).translate(x, y, z), c);
  }
  function line(coords, r, c) {
    const curve = new T.CatmullRomCurve3(coords.map((row) => new T.Vector3(...row)));
    add(new T.TubeGeometry(curve, coords.length * 3, r, 7, false), c);
  }
  function build() {
    const g = new T.BufferGeometry();
    for (const [key, a] of [
      ["position", p],
      ["normal", ns],
      ["color", cs],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(a, 3));
    g.setIndex(ix);
    const mesh = new T.Mesh(g, mat);
    node.add(mesh);
    return mesh;
  }
  return { add, sphere, line, build };
}

function shoes(parent, mat, color) {
  const { add, sphere, line, build } = part(parent, mat);
  const red = color || "#d72e33",
    redDark = color ? new T.Color(color).multiplyScalar(0.56) : "#a11c29",
    white = "#ffeacf",
    off = "#e3c6a2";
  const shoe = (x, y, z, a) => [x * (1 + 0.127 * cos(a)), y, z];
  add(
    rings(
      [
        [-0.228, 0.001, 0.001, 0, 0.087],
        [-0.228, 0.137, 0.252, 0, 0.087],
        [-0.218, 0.152, 0.269, 0, 0.087],
        [-0.208, 0.155, 0.27, 0, 0.087],
        [-0.167, 0.155, 0.271, 0, 0.087],
        [-0.151, 0.15, 0.263, 0, 0.087],
      ],
      32,
      shoe,
    ),
    white,
  );
  add(
    rings(
      [
        [-0.195, 0.156, 0.272, 0, 0.087],
        [-0.188, 0.156, 0.272, 0, 0.087],
      ],
      32,
      shoe,
    ),
    off,
  );
  add(
    rings(
      [
        [-0.156, 0.15, 0.262, 0, 0.087],
        [-0.132, 0.15, 0.259, 0, 0.087],
        [-0.106, 0.146, 0.25, 0, 0.08],
        [-0.078, 0.138, 0.228, 0, 0.064],
        [-0.056, 0.132, 0.204, 0, 0.044],
        [-0.015, 0.129, 0.165, 0, 0.008],
        [0.026, 0.125, 0.15, 0, -0.003],
        [0.064, 0.12, 0.143, 0, -0.004],
        [0.078, 0.112, 0.135, 0, -0.003],
        [0.084, 0.001, 0.001],
      ],
      32,
      shoe,
    ),
    red,
    (x, y) => (y > 0.022 ? 0.68 : 1),
  );
  sphere(0, -0.161, 0.273, 0.136, 0.067, 0.082, white);
  for (const s of [-1, 1]) {
    line(
      [
        [s * 0.146, -0.137, 0.184],
        [s * 0.121, -0.085, 0.151],
        [s * 0.104, -0.014, 0.105],
        [s * 0.11, 0.015, 0.07],
      ],
      0.008,
      redDark,
    );
    line(
      [
        [s * 0.12, -0.146, 0.267],
        [s * 0.11, -0.115, 0.252],
        [s * 0.065, -0.09, 0.246],
        [0, -0.078, 0.251],
      ],
      0.0045,
      off,
    );
  }
  for (let i = 0; i < 4; i++) {
    const y = -0.072 + 0.033 * i,
      z = 0.246 - 0.035 * i;
    for (const s of [-1, 1]) sphere(0.082 * s, y, z - 0.046, 0.018, 0.015, 0.018, redDark);
    line(
      [
        [-0.085, y + 0.005, z - 0.043],
        [-0.045, y + 0.008, z - 0.009],
        [0, y + 0.011, z],
        [0.048, y + 0.007, z - 0.009],
        [0.085, y + 0.006, z - 0.043],
      ],
      0.01,
      white,
    );
  }
  build();
}

function hand(node, mat, skin) {
  const { add, sphere, line, build } = part(node, mat);
  add(
    rings(
      [
        [-0.194, 0.008, 0.007],
        [-0.198, 0.063, 0.032],
        [-0.174, 0.082, 0.047],
        [-0.13, 0.094, 0.054],
        [-0.09, 0.087, 0.06],
        [-0.055, 0.071, 0.059],
        [-0.015, 0.061, 0.06],
        [0.015, 0.06, 0.059],
        [0.036, 0.052, 0.05],
      ],
      20,
    ),
    skin,
  );
  for (let i = 0; i < 4; i++) {
    const x = 0.061 - i * 0.041,
      tip = [0.325, 0.352, 0.334, 0.292][i],
      r = 0.022 - i * 0.001;
    const f = joint(node, x, -0.166, 0);
    f.rotation.z = 0.28 - 0.18 * i;
    const partF = part(f, mat);
    const l = tip - 0.166;
    partF.add(
      rings(
        [
          [-l, 0.004, 0.004, 0, 0.022],
          [-l + 0.006, r * 0.8, r * 0.79, 0, 0.021],
          [-l + 0.017, r, r, 0, 0.018],
          [-l * 0.55, r, r, 0, 0.002],
          [-0.025, r * 1.08, r * 1.11],
          [0.021, r, r * 1.3],
        ],
        12,
      ),
      skin,
    );
    partF.build();
  }
  sphere(0.067, -0.115, 0.016, 0.04, 0.05, 0.036, skin);
  line(
    [
      [0.067, -0.108, 0.012],
      [0.095, -0.122, 0.019],
      [0.128, -0.153, 0.027],
      [0.153, -0.185, 0.038],
    ],
    0.028,
    skin,
  );
  sphere(0.153, -0.185, 0.038, 0.028, 0.027, 0.028, skin);
  build();
}

function torsoMesh(parent, mat, look, col, trim) {
  const { add, sphere, line, build } = part(parent, mat);
  const skin = look.skin;
  const striped = look.outfit === "ocean";
  // Heights are measured from the ground so accessories can use the same scale.
  add(
    rings(
      [
        [2.54, 0.159, 0.143],
        [2.655, 0.157, 0.14],
        [2.717, 0.121, 0.115],
        [2.779, 0.115, 0.116],
        [2.85, 0.125, 0.13],
        [2.96, 0.149, 0.161],
      ],
      28,
    ),
    skin,
    () => 0.72,
  );
  const profile = [
    [1.713, 0.01, 0.01],
    [1.715, 0.337, 0.247],
    [1.723, 0.345, 0.254],
    [1.746, 0.342, 0.252],
    [1.779, 0.337, 0.248],
    [1.792, 0.331, 0.245],
    [1.823, 0.335, 0.247],
    [1.852, 0.326, 0.244],
    [1.9, 0.309, 0.243],
    [1.943, 0.31, 0.241],
    [2.04, 0.292, 0.237],
    [2.151, 0.294, 0.239],
    [2.255, 0.298, 0.237],
    [2.37, 0.307, 0.236],
    [2.49, 0.323, 0.234],
    [2.566, 0.338, 0.223],
    [2.591, 0.336, 0.21],
    [2.613, 0.317, 0.196],
    [2.64, 0.263, 0.169],
    [2.672, 0.17, 0.135],
    [2.68, 0.12, 0.121],
  ];
  function folds(x, y, z, a) {
    const crease = Math.exp(-((y - 1.886 + 0.038 * sin(2 * a)) ** 2) / 0.011);
    const l = 1 + 0.027 * crease * sin(3 * a + 20 * y) + 0.007 * sin(8 * a + 5 * y);
    return [x * l, y + 0.022 * sin(a) ** 2, z * l];
  }
  const shade = (x, y, z, i) =>
    0.96 + 0.025 * cos(36 * y + 8 * x) * sin(i * 1.28) - max(0, y - 2.48) * 1.2;
  add(rings(profile, 48, folds), col, shade);
  if (striped) {
    function section(y) {
      const i = profile.findIndex((r) => r[0] >= y),
        a = profile[i - 1],
        b = profile[i],
        t = (y - a[0]) / (b[0] - a[0]);
      return [y, a[1] + t * (b[1] - a[1]) + 0.003, a[2] + t * (b[2] - a[2]) + 0.003];
    }
    for (const [lo, hi] of [
      [1.775, 1.844],
      [1.978, 2.076],
      [2.202, 2.305],
      [2.436, 2.54],
    ]) {
      const rows = [
        section(lo),
        ...profile.filter((r) => r[0] > lo && r[0] < hi).map((r) => section(r[0])),
        section(hi),
      ];
      add(rings(rows, 48, folds), trim, shade);
    }
  }
  add(
    rings(
      [
        [2.657, 0.199, 0.213],
        [2.664, 0.201, 0.218],
        [2.674, 0.199, 0.216],
        [2.701, 0.147, 0.18],
        [2.706, 0.122, 0.122],
      ],
      40,
      (x, y, z, a) => [x, y - 0.047 * max(0, cos(a)) + 0.019 * sin(a) ** 2, z],
    ),
    striped ? "#095351" : look.outfit === "star" ? "#ffe3a2" : col,
    () => 0.89,
  );
  for (const y of [1.753, 1.762])
    add(
      rings(
        [
          [y, 0.343, 0.254],
          [y + 0.004, 0.343, 0.254],
        ],
        48,
        folds,
      ),
      trim,
      () => 0.79,
    );
  if (!striped && !shirtColour(look) && !["yellow", "green"].includes(look.outfit)) {
    const outline = new T.Shape();
    if (look.outfit === "berry") {
      outline.moveTo(0, -0.162);
      outline.bezierCurveTo(-0.35, 0.09, -0.105, 0.245, 0, 0.103);
      outline.bezierCurveTo(0.105, 0.245, 0.35, 0.09, 0, -0.162);
    } else {
      for (let i = 0; i < 10; i++) {
        const a = (i * PI) / 5,
          r = i % 2 ? 0.098 : 0.204,
          rp = i % 2 ? 0.204 : 0.098;
        const x = sin(a) * r,
          y = cos(a) * r,
          round = i % 2 ? 0.075 : 0.113;
        outline[i ? "lineTo" : "moveTo"](
          x * (1 - round) + round * sin(a - PI / 5) * rp,
          y * (1 - round) + round * cos(a - PI / 5) * rp,
        );
        outline.quadraticCurveTo(
          x,
          y,
          x * (1 - round) + round * sin(a + PI / 5) * rp,
          y * (1 - round) + round * cos(a + PI / 5) * rp,
        );
      }
    }
    outline.closePath();
    // Fit an appliqué to the curve of the chest. Radial bands follow the cloth,
    // with a darkened rim and rolled edge that also read in a side view.
    const pts = outline
      .getPoints(look.outfit === "berry" ? 30 : 5)
      .slice(0, -1)
      .reverse();
    const levels = [
      [1.04, -0.001, 0.45],
      [1.034, 0.003, 0.56],
      [1.006, 0.005, 0.78],
      [1, 0.011, 0.94],
      [0.973, 0.015, 1],
      [0.927, 0.015, 1],
      [0.91, 0.013, 0.75],
      [0.894, 0.015, 1],
      [0.785, 0.015, 1],
      [0.655, 0.015, 1],
      [0.515, 0.015, 1],
      [0.38, 0.015, 1],
      [0.251, 0.015, 1],
      [0.001, 0.015, 1],
    ];
    const g = rings(levels, pts.length, (_, depth, __, a, j) => {
      const [size, d] = levels[j];
      const pt = pts[Math.round((a * pts.length) / tau)];
      const x = pt.x * size + 0.018,
        y = pt.y * size + 2.3;
      const radius = 0.301 + 0.095 * (y - 2.3);
      return [x, y, 0.238 * sqrt(1 - (x / radius) ** 2) + d];
    });
    add(g, trim, (x, y, z, i) => levels[Math.floor(i / pts.length)][2]);
  }
  build();
}

function upperLimb(node, mat, look, col, trim) {
  const { add, build } = part(node, mat);
  add(
    rings(
      [
        [-0.54, 0.012],
        [-0.526, 0.057],
        [-0.492, 0.079],
        [-0.456, 0.089],
        [-0.387, 0.092],
        [-0.31, 0.095],
        [-0.21, 0.102],
        [-0.07, 0.103],
        [0.017, 0.079],
        [0.048, 0.001],
      ],
      24,
    ),
    look.skin,
    (x, y) => 1 - 0.4 * max(0, min(1, (y + 0.381) / 0.09)),
  );
  const cloth = [
    [-0.31, 0.001],
    [-0.31, 0.129],
    [-0.302, 0.135],
    [-0.281, 0.132],
    [-0.268, 0.13],
    [-0.248, 0.126],
    [-0.18, 0.12],
    [-0.074, 0.118],
    [0, 0.114],
    [0.059, 0.098],
    [0.092, 0.069],
    [0.108, 0.038],
    [0.111, 0.009],
  ];
  add(rings(cloth, 28), col, (x, y) => (y < -0.301 ? 0.76 : 1));
  if (look.outfit === "ocean")
    add(
      rings(
        [
          [-0.21, 0.124],
          [-0.129, 0.121],
        ],
        28,
      ),
      trim,
    );
  add(
    rings(
      [
        [-0.27, 0.132],
        [-0.264, 0.131],
      ],
      28,
    ),
    trim,
    () => 0.77,
  );
  build();
}
function lowerLimb(node, mat, skin) {
  const { add, build } = part(node, mat);
  add(
    rings(
      [
        [-0.537, 0.026],
        [-0.52, 0.057],
        [-0.5, 0.061],
        [-0.454, 0.062],
        [-0.347, 0.075],
        [-0.22, 0.09],
        [-0.147, 0.092],
        [-0.09, 0.09],
        [-0.03, 0.09],
        [0.023, 0.088],
        [0.041, 0.074],
        [0.064, 0.049],
        [0.078, 0.016],
      ],
      24,
    ),
    skin,
  );
  build();
}
const denim = "#2e3962",
  seam = "#495483",
  stitch = "#bb8451";
function upperLeg(node, mat) {
  const { add, build, line } = part(node, mat);
  add(
    rings(
      [
        [-0.865, 0.015],
        [-0.851, 0.069],
        [-0.819, 0.116],
        [-0.766, 0.142],
        [-0.711, 0.14],
        [-0.663, 0.143],
        [-0.601, 0.139],
        [-0.531, 0.144],
        [-0.407, 0.155],
        [-0.28, 0.163],
        [-0.2, 0.172],
        [-0.1, 0.178, 0.195],
        [0, 0.178, 0.212],
        [0.086, 0.158, 0.199],
        [0.146, 0.144, 0.153],
        [0.174, 0.096, 0.1],
        [0.18, 0.001],
      ],
      28,
      (x, y, z, a) => {
        const fold = 0.008 * sin(a * 2 + 46 * y) * Math.exp(-((y + 0.647) ** 2) / 0.01);
        return [x + sin(a) * fold, y, z + cos(a) * fold];
      },
    ),
    denim,
    (x, y, z, i) => 0.96 + 0.037 * sin(x * 47 + 38 * y) + 0.02 * cos(i) - 0.27 * max(0, -x / 0.16),
  );
  line(
    [
      [0.17, 0.003, 0.032],
      [0.164, -0.222, 0.029],
      [0.148, -0.47, 0.028],
      [0.14, -0.682, 0.025],
    ],
    0.005,
    seam,
  );
  line(
    [
      [0.017, 0.043, 0.202],
      [0.057, -0.012, 0.204],
      [0.121, -0.051, 0.146],
      [0.166, -0.057, 0.076],
    ],
    0.0045,
    stitch,
  );
  build();
}

function lowerLeg(node, mat, rolled) {
  const { add, build, line } = part(node, mat);
  const end = rolled ? -0.586 : -0.648;
  add(
    rings(
      [
        [-0.718, 0.114],
        [-0.714, 0.114],
        [-0.608, 0.112],
        [-0.537, 0.111],
      ],
      24,
    ),
    "#bfa494",
    (x, y) => 0.94 - 1.3 * (y + 0.72),
  );
  add(
    rings(
      [
        [end, 0.053],
        [end, 0.139],
        [end + 0.01, 0.148],
        [end + 0.059, 0.146],
        [end + 0.083, 0.145],
        [-0.44, 0.133],
        [-0.33, 0.139],
        [-0.201, 0.145],
        [-0.167, 0.14],
        [-0.132, 0.139],
        [-0.09, 0.138],
        [-0.049, 0.134],
        [0.002, 0.137],
        [0.042, 0.124],
        [0.079, 0.106],
        [0.112, 0.065],
        [0.126, 0.001],
      ],
      28,
      (x, y, z, a) => {
        const fold =
          0.008 * cos(a * 3 + 47 * y) * Math.exp(-((y + 0.15) ** 2) / 0.007) +
          0.005 * sin(a * 2 + 33 * y) * Math.exp(-((y + 0.535) ** 2) / 0.008);
        return [x + sin(a) * fold, y, z + cos(a) * fold];
      },
    ),
    denim,
    (x, y, z, i) => 0.96 + 0.034 * cos(y * 40 + x * 29) + 0.022 * cos(i),
  );
  line(
    [
      [0.136, -0.039, 0.023],
      [0.139, -0.214, 0.038],
      [0.13, -0.439, 0.031],
      [0.144, end + 0.014, 0.023],
    ],
    0.005,
    seam,
  );
  if (rolled)
    add(
      rings(
        [
          [end - 0.003, 0.136],
          [end + 0.002, 0.154],
          [end + 0.015, 0.163],
          [end + 0.105, 0.161],
          [end + 0.13, 0.15],
          [end + 0.131, 0.137],
        ],
        28,
      ),
      "#8993b1",
    );
  add(
    rings(
      [
        [end + 0.042, 0.15],
        [end + 0.046, 0.15],
      ],
      28,
    ),
    stitch,
    () => 0.64,
  );
  build();
}

const palette = {
  yellow: ["#ffb814", "#ffb814"],
  green: ["#389b65", "#389b65"],
  star: ["#ffb300", "#fffae6"],
  berry: ["#fb5360", "#fff2df"],
  ocean: ["#107575", "#a1f1ce"],
  violet: ["#8a50da", "#ffdf66"],
};
export function makeBody(look) {
  const root = new T.Group(),
    body = joint(root),
    head = joint(root, 0, 3.36, 0);
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.73,
    metalness: 0,
  });
  const storeColour = shirtColour(look);
  if (storeColour) look = { ...look, outfit: "shop" };
  const [col, trim] = storeColour
    ? [storeColour, storeColour]
    : palette[look.outfit] || palette.star;
  const mid = joint(body, 0, -1.65);
  torsoMesh(mid, mat, look, col, trim);
  const seat = part(body, mat);
  seat.add(
    rings(
      [
        [-0.138, 0.064, 0.021, 0, -0.043],
        [-0.126, 0.175, 0.081, 0, -0.021],
        [-0.07, 0.265, 0.157, 0, 0.007],
        [0, 0.308, 0.201],
        [0.098, 0.311, 0.222],
        [0.163, 0.304, 0.216],
        [0.173, 0.01, 0.01],
      ],
      32,
    ),
    denim,
    () => 0.82,
  );
  seat.line(
    [
      [0, 0.105, 0.223],
      [0, 0, 0.201],
      [0, -0.055, 0.165],
      [0, -0.105, 0.109],
    ],
    0.004,
    stitch,
  );
  seat.build();
  const limbs = [-1, 1].map((s) => {
    const armPivot = joint(body, 0.308 * s, 0.9);
    armPivot.scale.x = s;
    const shoulder = joint(armPivot);
    const elbow = joint(shoulder, 0, -0.462),
      wrist = joint(elbow, 0, -0.495);
    wrist.scale.setScalar(1.1);
    upperLimb(shoulder, mat, look, col, trim);
    lowerLimb(elbow, mat, look.skin);
    hand(wrist, mat, look.skin);
    const legPivot = joint(root, 0.164 * s, 1.65);
    legPivot.scale.x = s;
    const thigh = joint(legPivot);
    const knee = joint(thigh, 0, -0.74),
      ankle = joint(knee, 0, -0.712);
    upperLeg(thigh, mat);
    lowerLeg(knee, mat, look.outfit === "ocean");
    thigh.children[1].scale.x = 1.08;
    knee.children[1].scale.x = 1.1;
    ankle.scale.set(1.17, 1, 1.06);
    shoes(ankle, mat, shoeColour(look));
    return { s, shoulder, elbow, wrist, thigh, knee, ankle };
  });
  function pose({
    time = 0,
    phase = 0,
    walk = 0,
    wave = 0,
    think = 0,
    cheer = 0,
    nod = 0,
    calm = 0,
    move,
  } = {}) {
    root.position.y = move?.lift ?? 0;
    const w = walk,
      idle = 1 - w,
      t = time;
    const breath = sin(2.55 * t) * idle;
    // Heel lift and leg lengths share a common height so that the soles
    // stay planted throughout the rise, even if cheering is interrupted.
    const toes = 0.172 * cheer * cheer;
    const liftBody = 0.312 * sin(toes) - 0.228 * (1 - cos(toes));
    const hipY =
      1.644 + liftBody - (move?.sink ?? 0) - w * (0.024 + 0.038 * cos(2 * phase)) + 0.004 * breath;
    const sway =
      w * 0.047 * sin(phase) +
      idle * (0.03 + 0.018 * sin(1.73 * t)) -
      wave * 0.062 +
      (move?.lean ?? 0);
    body.position.set(sway, hipY, 0);
    body.scale.y = 1 + breath * 0.008;
    body.rotation.set(
      w * 0.047,
      w * -0.13 * cos(phase) + idle * 0.051 * sin(t * 0.9),
      w * -0.026 * sin(phase) + idle * 0.009 * sin(t * 1.7) + wave * 0.035,
    );
    head.position.set(
      sway + body.rotation.z * -0.98,
      3.36 + (hipY - 1.644) * 0.88 + 0.009 * breath,
      0.04 * w,
    );
    head.rotation.set(
      0.012 * sin(t * 2.2) * idle + 0.017 * w * sin(phase * 2),
      -0.034 * w * cos(phase) + 0.047 * idle * sin(t * 1.3),
      0.015 * idle * sin(t * 1.21) - 0.019 * w * sin(phase) + wave * 0.074,
    );
    body.rotation.z += (move?.tilt ?? 0) + 0.032 * think - 0.028 * calm - 0.011 * cheer;
    body.rotation.y += 0.085 * think - 0.07 * calm;
    head.position.x -= 0.022 * think - 0.032 * calm;
    head.rotation.x += nod - 0.085 * think - 0.066 * cheer + 0.06 * calm;
    head.rotation.y -= 0.112 * think;
    head.rotation.z += (move?.tilt ?? 0) + 0.13 * think - 0.076 * calm + 0.047 * cheer;
    for (const { s, shoulder, elbow, wrist, thigh, knee, ankle } of limbs) {
      const hello = s > 0 ? wave : 0;
      const swing = s * cos(phase) * w;
      shoulder.rotation.order = "ZXY";
      shoulder.rotation.z = 0.387 - 0.14 * w + 0.027 * idle * sin(2 * t + s) + hello * 0.521;
      shoulder.rotation.x = 0.029 + 0.425 * swing - 0.29 * hello;
      elbow.rotation.order = "ZXY";
      elbow.rotation.z = -0.089 + 0.033 * w + hello * (1.748 + 0.146 * cos(7.8 * t));
      elbow.rotation.x = -0.124 - 0.22 * w + 0.08 * swing - 0.04 * hello;
      wrist.rotation.order = "ZXY";
      wrist.rotation.z = -0.064 + hello * (0.451 + 0.273 * cos(7.8 * t - 0.57));
      wrist.rotation.x = 0.022 * idle - 0.215 * hello;
      wrist.rotation.y = -2.31 + hello * 2.113 + 0.149 * swing;
      // Swing the elbow clear of the chest on its way to the chin or heart.
      // Settle the opposite arm at the child's side. Arc each wrist in front
      // of the shoulder on the way up to keep the silhouette compact.
      const chin = s > 0 ? think : 0,
        heart = s < 0 ? calm : 0;
      const reach = chin + heart,
        bend = sin(PI * reach);
      const arcUp = sin(PI * cheer);
      const relax = think + calm - reach;
      const target = (current, a, b, c) =>
        current * (1 - reach - cheer) + a * chin + b * heart + c * cheer;
      shoulder.rotation.z = target(shoulder.rotation.z, 0.245, 0.32, 2.21) - 0.105 * relax;
      shoulder.rotation.x =
        target(shoulder.rotation.x, -0.499, -0.4, -0.766) - 0.32 * bend - 0.123 * arcUp;
      elbow.rotation.z = target(elbow.rotation.z, -2.707, -2.359, 0.495) + 0.195 * arcUp;
      elbow.rotation.x =
        target(elbow.rotation.x, -0.701, -0.557, 0.446) - 0.52 * bend - 0.86 * arcUp;
      wrist.rotation.z = target(wrist.rotation.z, -0.271, 0.048, 0.059);
      wrist.rotation.x = target(wrist.rotation.x, 0.055, 0.458, 0.116);
      wrist.rotation.y = target(wrist.rotation.y, -2.68, -2.872, -0.34);
      for (let i = 0; i < 4; i++) {
        const f = wrist.children[i];
        f.rotation.x = -(1 - hello) * (0.474 + 0.105 * i);
        f.rotation.x = target(f.rotation.x, i === 0 ? -0.16 : -1.22, -0.11, -0.06);
        f.rotation.z = (0.28 - 0.176 * i) * (0.27 + 0.73 * (hello + cheer) + 0.11 * heart);
      }
      if (move) shopArm(move, s, shoulder, elbow, wrist);
      // Two-link IK. A planted foot slides backwards by exactly the length of
      // the travelled ground until the rear foot rolls from heel to toe.
      let q = (phase / tau + (s < 0 ? 0.5 : 0)) % 1;
      if (q < 0) q++;
      const flight = q >= 0.5 ? 2 * q - 1 : 0;
      const arc = sin(PI * flight);
      const z =
        w *
          (q < 0.5
            ? 0.525 - 2.1 * q
            : -0.525 - 1.05 * flight + 2.1 * flight * flight * (3 - 2 * flight)) +
        idle * s * 0.03;
      const roll =
        toes +
        w *
          (q < 0.5
            ? -0.142 * max(0, 1 - q / 0.097) + 0.31 * max(0, (q - 0.4) / 0.1)
            : 0.31 - 0.452 * flight + 0.531 * sin(tau * flight));
      const lift =
        0.145 * w * arc * arc +
        max(0.347 * sin(roll), -0.174 * sin(roll)) -
        0.228 * (1 - cos(roll));
      const dx = 0.163 * idle + 0.054 * w - s * sway;
      const dy = hipY - 0.228 - lift;
      const legY = Math.hypot(dx, dy);
      const len = min(1.452, Math.hypot(legY, z));
      const upper = acos(min(1, (len * len + 0.74 * 0.74 - 0.712 * 0.712) / (2 * len * 0.74)));
      const lower = acos(min(1, (len * len + 0.712 * 0.712 - 0.74 * 0.74) / (2 * len * 0.712)));
      thigh.parent.position.set(s * 0.164 + sway, hipY, 0);
      thigh.rotation.order = "ZXY";
      thigh.rotation.z = atan2(dx, dy);
      thigh.rotation.x = -atan2(z, legY) - upper;
      knee.rotation.x = upper + lower;
      ankle.rotation.order = "XZY";
      ankle.rotation.x = roll - knee.rotation.x - thigh.rotation.x;
      ankle.rotation.z = -thigh.rotation.z;
      ankle.rotation.y = (0.218 + s * 0.092) * idle + 0.095 * w;
    }
  }
  pose({});
  return { root, head, body, pose };
}
