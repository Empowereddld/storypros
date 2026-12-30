import * as T from "three";
import { makeHair } from "./hair.js";
const { sin, cos, PI, sqrt, max, min, pow, abs, exp } = Math;
const c = (s) => new T.Color(s);
const sat = (v) => min(1, max(0, v));
const mix = (v, w, t) => v + (w - v) * t;
const skinMat = (color, props = {}) =>
  new T.MeshStandardMaterial({ color, roughness: 0.68, ...props });
const sphere = new T.SphereGeometry(1, 32, 20);
sphere.userData.keep = true;
function mesh(p, geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  p.add(m);
  return m;
}
function oval(p, mat, x, y, z, w, h, d) {
  const m = mesh(p, sphere, mat, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
function line(p, mat, pts, r, segments = 24) {
  let curve = new T.CatmullRomCurve3(pts.map((pt) => new T.Vector3(...pt)));
  const g = new T.TubeGeometry(curve, segments, typeof r === "number" ? r : 1, 9, false);
  if (typeof r !== "number") {
    let pos = g.attributes.position;
    for (let i = 0; i <= segments; i++) {
      let t = i / segments,
        center = curve.getPointAt(t),
        s = r(t);
      for (let j = i * 10; j < i * 10 + 10; j++) {
        const v = new T.Vector3()
          .fromBufferAttribute(pos, j)
          .sub(center)
          .multiplyScalar(s)
          .add(center);
        pos.setXYZ(j, v.x, v.y, v.z);
      }
    }
    g.computeVertexNormals();
  }
  return mesh(p, g, mat);
}
function grid(w, h, point, mat, parent) {
  const xyz = [],
    colors = [],
    index = [],
    uv = [];
  for (let j = 0; j <= h; j++) {
    for (let i = 0; i <= w; i++) {
      const [x, y, z, rgb, U, V] = point(i / w, j / h);
      xyz.push(x, y, z);
      if (U != null) uv.push(U, V);
      if (rgb) colors.push(...rgb.toArray());
      if (j && i) {
        const a = (w + 1) * j + i;
        index.push(a - w - 2, a - w - 1, a, a, a - 1, a - w - 2);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  if (uv.length) g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  if (colors.length) g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return mesh(parent, g, mat);
}
function irisMap() {
  const S = 256;
  const data = new Uint8Array(S * S * 4);
  const colors = ["#221222", "#2c151b", "#aa5823", "#512318", "#211119"].map(c);
  for (let j = 0; j < S; j++)
    for (let i = 0; i < S; i++) {
      const x = ((i + 0.5 - S / 2) * 2) / S,
        y = ((j + 0.5 - S / 2) * 2) / S;
      const r = sqrt(x * x + y * y),
        a = Math.atan2(y, x);
      const v =
        (sin(77 * a + r * 6) + sin(134 * a + cos(18 * a) * 4) + sin(a * 53) + cos(a * 256)) * 0.034;
      const col = c("#1c0e12")
        .lerp(colors[2], sat(0.47 - y * 0.58 + v * 1.5 + (0.77 - r) * 0.6))
        .lerp(colors[4], sat((r - 0.79) * 5.5))
        .lerp(colors[0], sat((0.645 - r) * 25));
      if (r < 0.58) col.lerp(c("#100b17"), 0.65);
      col.convertLinearToSRGB();
      let d = (j * S + i) * 4;
      data[d] = col.r * 255;
      data[d + 1] = col.g * 255;
      data[d + 2] = col.b * 255;
      data[d + 3] = 255;
    }
  const tex = new T.DataTexture(data, S, S);
  tex.colorSpace = T.SRGBColorSpace;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  tex.userData.keep = true;
  return tex;
}
const iris = irisMap();
const gaussian = (x, y, dx, dy) => exp(-((x / dx) ** 2 + (y / dy) ** 2));
function radii(y) {
  const k = y < 0 ? y / 0.536 : y / 0.55;
  const t = sqrt(max(0, 1 - k * k));
  return [0.55 * t * (1 - 0.14 * max(-k, 0)), 0.512 * t, 0.022 * -k];
}
function shape(x, y) {
  let [w, d, o] = radii(y),
    a = abs(x);
  const z = d * pow(max(0, 1 - (a / max(w, 0.0001)) ** 2.18), 0.5) + o;
  const bridge = 0.041 * gaussian(x, y, 0.065, 0.143);
  const button =
    0.076 * gaussian(x, y + 0.132, 0.073, 0.05) +
    0.016 * gaussian(a - 0.048, y + 0.148, 0.024, 0.023);
  return (
    z +
    bridge +
    button +
    0.038 * gaussian(a - 0.25, y + 0.174, 0.141, 0.12) -
    0.009 * gaussian(a - 0.16, y + 0.221, 0.023, 0.019) +
    0.047 * gaussian(x, y + 0.29, 0.25, 0.205) -
    0.026 * gaussian(a - 0.188, y + 0.022, 0.141, 0.119)
  );
}
export function makeFace(parent, look) {
  const face = new T.Group();
  parent.add(face);
  const skin = c(look.skin);
  const hairTone = c(look.hair);
  const faceType = look.face || "bright";
  // Each face must read as a different person at thumbnail size, so the
  // four differ in eye shape, brows, mouth, cheeks and head width together.
  const {
    openness,
    tilt,
    separation,
    eyeSize,
    lashes,
    arch,
    slant,
    browWidth,
    smileWidth,
    fullness,
    roundness,
    blush,
    freckles,
  } = {
    // Big round eyes and an open smile.
    bright: {
      openness: 1,
      tilt: 0.008,
      separation: 0.191,
      eyeSize: 1,
      lashes: 1,
      arch: 0.036,
      slant: 0.022,
      browWidth: 1,
      smileWidth: 0.163,
      fullness: 1,
      roundness: 1,
      blush: 0,
      freckles: false,
    },
    // Calm almond eyes with long lashes, thin brows, rosy cheeks, closed smile.
    gentle: {
      openness: 0.74,
      tilt: 0.012,
      separation: 0.194,
      eyeSize: 1.04,
      lashes: 1.9,
      arch: 0.02,
      slant: 0.034,
      browWidth: 0.62,
      smileWidth: 0.142,
      fullness: 0.36,
      roundness: 1.01,
      blush: 0.6,
      freckles: false,
    },
    // Round cheeks, small wide-set eyes, freckles and a little smile.
    soft: {
      openness: 1.04,
      tilt: -0.006,
      separation: 0.212,
      eyeSize: 0.8,
      lashes: 0.8,
      arch: 0.016,
      slant: 0.004,
      browWidth: 0.9,
      smileWidth: 0.112,
      fullness: 0.6,
      roundness: 1.075,
      blush: 0.3,
      freckles: true,
    },
    // Upturned eyes, bold high brows and the biggest grin.
    sunny: {
      openness: 0.9,
      tilt: 0.02,
      separation: 0.196,
      eyeSize: 1.1,
      lashes: 1.2,
      arch: 0.056,
      slant: 0.036,
      browWidth: 1.25,
      smileWidth: 0.205,
      fullness: 1.18,
      roundness: 0.955,
      blush: 0.2,
      freckles: false,
    },
  }[faceType];
  face.scale.set(1.026 * roundness, 1, 1);
  const dark = skin.clone().multiply(c("#8f4724"));
  const warm = skin.clone().multiply(c("#cc724d"));
  const tone = skinMat(skin);
  const rosy = c("#f0606c").lerp(skin, 0.42);
  const bright = new T.MeshBasicMaterial({ color: "#fffdf9" });
  const base = skinMat("#ffffff", {
    vertexColors: true,
    side: T.FrontSide,
    emissive: skin.clone().multiplyScalar(0.07),
  });
  // Soft occlusion in the folds of the ears, under the hairline and above the eyes.
  grid(
    148,
    112,
    (u, v) => {
      let theta = (u - 0.5) * PI * 2,
        phi = (v - 0.5) * PI;
      let y = sin(phi) * (v < 0.5 ? 0.536 : 0.55);
      const [w, d, o] = radii(y),
        x = w * sin(theta),
        a = abs(x);
      const front = cos(theta) > 0;
      const z = front ? shape(x, y) : o + d * cos(theta);
      let colour = skin.clone();
      if (front) {
        const socket = gaussian(a - 0.18, y - 0.028, 0.15, 0.115);
        const ao =
          gaussian(x, y + 0.18, 0.066, 0.016) * 0.21 +
          socket * 0.47 +
          0.12 * gaussian(x, y + 0.13, 0.083, 0.053) +
          0.25 * gaussian(a - 0.162, y + 0.222, 0.02, 0.018) +
          0.23 * gaussian(a - 0.2, y - 0.113, 0.134, 0.039) +
          gaussian(x, y + 0.41, 0.13, 0.04) * 0.13;
        colour.lerp(warm, sat(ao + 0.2 * gaussian(x, y + 0.133, 0.08, 0.064)));
        if (look.style !== "bare")
          colour.lerp(
            dark,
            0.5 * sat((y - 0.175) * 7) + 0.28 * sat((a - 0.33) * 6) * sat((y + 0.07) * 7),
          );
        colour.lerp(dark, 0.23 * sat((-y - 0.354) * 5));
        colour.multiplyScalar(1 + 0.18 * gaussian(x, y + 0.12, 0.055, 0.02));
        colour.lerp(c("#b26a40").multiply(skin), 0.18 * sat((a - 0.36) * 6));
        if (blush)
          colour.lerp(rosy, 0.6 * blush * gaussian(a - 0.305, y + 0.172, 0.085, 0.058));
      }
      return [x, y, z, colour];
    },
    base,
    face,
  );
  const earShadow = skinMat(warm.clone().lerp(skin, 0.35));
  const frame = skinMat("#3d2158", { roughness: 0.34 });
  const aqua = skinMat("#0ea7ad", { roughness: 0.32 });
  const tip = skinMat(skin.clone().lerp(warm, 0.17));

  const browMat = skinMat(
    look.style === "bare" ? "#42291e" : hairTone.clone().lerp(c("#28121a"), 0.49),
  );
  const lash = skinMat("#311722", { roughness: 0.74 });
  const eyeMat = skinMat("#ffffff", {
    vertexColors: true,
    roughness: 0.38,
    side: T.DoubleSide,
  });
  const irisMat = new T.MeshBasicMaterial({ map: iris });
  const motions = [];
  // Store expression deltas once on the original mesh. Keeping the base
  // coordinates fixed avoids drift when a child replays a gesture.
  function animate(object, targets) {
    const pos = object.geometry.attributes.position;
    const rest = pos.array.slice();
    const changes = Object.entries(targets).map(([channel, fn]) => {
      const d = new Float32Array(rest.length);
      for (let i = 0; i < rest.length; i += 3) {
        const [x, y, z] = fn(rest[i], rest[i + 1], rest[i + 2]);
        d[i] = x - rest[i];
        d[i + 1] = y - rest[i + 1];
        d[i + 2] = z - rest[i + 2];
      }
      return [channel, d];
    });
    motions.push((weights) => {
      pos.array.set(rest);
      for (const [channel, d] of changes) {
        const t = weights[channel];
        if (t > 0) for (let i = 0; i < d.length; i++) pos.array[i] += t * d[i];
      }
      pos.needsUpdate = true;
    });
  }
  const eyes = [];
  for (const s of [-1, 1]) {
    const ear = oval(face, tone, s * 0.519, -0.081, 0.02, 0.093, 0.119, 0.068);
    ear.rotation.z = -s * 0.28;
    oval(face, earShadow, s * 0.546, -0.079, 0.073, 0.041, 0.066, 0.016).rotation.z = -s * 0.24;
    oval(face, tip, s * 0.537, -0.104, 0.087, 0.026, 0.038, 0.015);
    if (look.aids) {
      line(
        face,
        aqua,
        [
          [s * 0.588, -0.145, -0.038],
          [s * 0.621, -0.059, -0.017],
          [s * 0.602, 0.031, 0.032],
          [s * 0.551, 0.05, 0.059],
          [s * 0.528, 0.015, 0.084],
        ],
        0.025,
      );
      line(
        face,
        skinMat("#094869"),
        [
          [s * 0.531, 0.021, 0.086],
          [s * 0.566, -0.015, 0.092],
          [s * 0.554, -0.077, 0.102],
        ],
        0.01,
      );
      oval(face, aqua, s * 0.551, -0.084, 0.1, 0.021, 0.024, 0.014);
    }
    oval(face, earShadow, s * 0.039, -0.16, shape(0.039, -0.16) - 0.003, 0.012, 0.005, 0.006);
    const group = new T.Group();
    face.add(group);

    const X = separation;
    group.position.set(X * s, -0.026, shape(X, -0.026) - 0.007);
    group.rotation.y = s * 0.349;
    group.scale.set(eyeSize, eyeSize, 1);
    // Domed white of eye, shaped by upper and lower eyelids.
    const eyeCurve = (q, t) => {
      const r = sqrt(max(0, 1 - q * q)),
        k = 0.121 * r;
      const x = q * 0.154,
        y = tilt * s * q + mix(-0.83 * k, 1.07 * k, t) * openness;
      const z = 0.062 - 0.058 * ((x / 0.154) ** 2 + (y / 0.133) ** 2);
      return [x, y, z];
    };
    const white = grid(
      46,
      22,
      (u, t) => {
        const q = 2 * u - 1;
        const col = c("#fffcf7").lerp(c("#b68b77"), 0.42 * pow(t, 3) + 0.24 * pow(q, 4));
        return [...eyeCurve(q, t), col];
      },
      eyeMat,
      group,
    );
    const points = (t) =>
      Array.from({ length: 21 }, (_, i) => {
        const [x, y, z] = eyeCurve(-cos((i * PI) / 20), t);
        return [x, y, z + 0.001];
      });
    const upper = line(
      group,
      lash,
      points(1),
      (t) => 0.001 + lashes * (0.009 + 0.004 * (s > 0 ? t : 1 - t)) * pow(sin(t * PI), 0.6),
      36,
    );
    const lower = line(
      group,
      earShadow,
      points(0),
      (t) => 0.0001 + 0.0029 * pow(sin(t * PI), 0.6),
      32,
    );
    const irisParts = [];
    const disc = (ox, oy, w, h, mat, dz) => {
      const part = grid(
        48,
        10,
        (u, v) => {
          const px = cos(-2 * PI * u) * v,
            py = sin(-2 * PI * u) * v;
          const x = -0.016 * s + ox + px * w,
            y = 0.008 + oy + py * h;
          const z = 0.062 - 0.058 * ((x / 0.154) ** 2 + (y / 0.133) ** 2);
          return [x, y, z + dz, null, 0.5 + 0.5 * px, 0.5 + 0.5 * py];
        },
        mat,
        group,
      );
      irisParts.push(part);
    };
    disc(0, 0, 0.095 * sqrt(openness), 0.095 * sqrt(openness), irisMat, 0.002);
    disc(-0.029, 0.039, 0.018, 0.019, bright, 0.003);
    disc(-0.051, 0.018, 0.005, 0.005, bright, 0.003);
    const rimPts = Array.from({ length: 20 }, (_, i) => {
      const [x, y, z] = eyeCurve(-cos((i * PI) / 19), 1);
      return [x, y + 0.016, z - 0.018];
    });
    const crease = line(group, earShadow, rimPts, (t) => 0.0005 + 0.0024 * sin(t * PI), 30);
    disc(0.034, -0.03, 0.009, 0.009, bright, 0.003);
    // Wrap the lash around the eyelid, up into a happy arch for a laugh
    // and down into a soft curve for a quiet breath.
    for (const piece of [white, upper, lower, crease, ...irisParts]) {
      const isLash = piece === upper;
      const isIris = irisParts.includes(piece);
      const shut = (arch) => (x, y, z) => {
        const q = x / 0.154;
        const r = sqrt(max(0, 1 - q * q));
        const baseline = tilt * s * q;
        const edge = baseline + 1.07 * 0.121 * r * openness;
        const line = baseline - 0.01 + arch * (1 - q * q);
        // The eye group is scaled in x and y, so measure the face in head units.
        const ox = X * s + eyeSize * x * cos(group.rotation.y);
        const faceZ =
          shape(ox, eyeSize * line + group.position.y) -
          group.position.z +
          eyeSize * x * sin(group.rotation.y);
        return [
          x,
          line + (isLash ? y - edge : 0),
          faceZ / cos(group.rotation.y) + (isLash ? 0.009 : 0),
        ];
      };
      const targets = { shut: shut(-0.03), laugh: shut(0.066) };
      // The pupils travel over the same dome as the white of the eye.
      if (isIris)
        targets.gaze = (x, y, z) => {
          const dome = (x, y) => 0.062 - 0.058 * ((x / 0.154) ** 2 + (y / 0.133) ** 2);
          const a = x + 0.038,
            b = min(y + 0.029, eyeCurve(a / 0.154, 1)[1] - 0.005);
          return [a, b, z + dome(a, b) - dome(x, y)];
        };
      if (isIris) {
        // Straight interpolation between two points on a curved iris places
        // the pupil inside the sclera. Restore the arc for intermediate gazes.
        targets.gazeArc = (x, y, z) => {
          const [a, b] = targets.gaze(x, y, z);
          const curve = 0.058 * (((a - x) / 0.154) ** 2 + ((b - y) / 0.133) ** 2);
          return [x, y, z + curve];
        };
      }
      animate(piece, targets);
    }
    eyes.push({ white, upper, lower, crease, irisParts });
    const fringe = look.style === "bob" || look.style === "fringe";
    const browPts = Array.from({ length: 11 }, (_, i) => {
      let t = i / 10,
        x = 0.077 + 0.219 * t,
        y = 0.168 + arch * sin(t * PI) - slant * t + 0.005 * s - (fringe ? 0.017 : 0);
      return [s * x, y, shape(x, y) + 0.01];
    });
    const brow = line(
      face,
      browMat,
      browPts,
      (t) => 0.002 + browWidth * 0.021 * pow(sin(PI * t), 0.42) * (1.3 - 0.72 * t),
    );
    const browShift = (rise, bend) => (x, y, z) => {
      const t = sat((abs(x) - 0.077) / 0.219);
      const shift = rise + bend * sin(t * PI);
      const next = y + shift * (fringe && shift > 0 ? 0.6 : 1);
      return [x, next, z + shape(x, next) - shape(x, y)];
    };
    animate(brow, {
      think: s > 0 ? browShift(0.035, 0.018) : browShift(-0.012, -0.009),
      cheer: browShift(0.026, 0.015),
      joy: browShift(0.014, 0.007),
      calm: look.glasses ? browShift(-0.004, -0.009) : browShift(-0.028, -0.016),
    });
    if (look.glasses) {
      const glasses = new T.Group();
      face.add(glasses);
      glasses.position.set(0.205 * s, -0.024, 0.587);
      glasses.rotation.y = s * 0.208;
      const rim = new T.TorusGeometry(0.18, 0.017, 10, 64);
      mesh(glasses, rim, frame).scale.set(1.085, 1, 1);
      const glint = skinMat("#b196bc");
      const arc = Array.from({ length: 12 }, (_, i) => [
        0.195 * cos(1.7 + i * 0.08),
        0.18 * sin(1.7 + i * 0.08),
        0.016,
      ]);
      line(glasses, glint, arc, 0.0028);
      line(
        face,
        frame,
        [
          [s * 0.393, -0.002, 0.552],
          [s * 0.445, 0.019, 0.515],
          [s * 0.505, 0.017, 0.316],
          [s * 0.548, 0.018, 0.071],
          [s * 0.564, -0.036, -0.062],
        ],
        0.017,
      );
    }
  }
  if (look.glasses)
    line(
      face,
      frame,
      [
        [-0.045, -0.012, 0.622],
        [0, 0.002, 0.634],
        [0.045, -0.012, 0.622],
      ],
      0.015,
    );
  // Curve the smile around the cheeks. Narrow lips meet at both corners.
  const lips = skinMat(skin.clone().lerp(c("#8a2e2b"), 0.45));
  const mouth = skinMat("#400f15", { side: T.DoubleSide });
  const tooth = skinMat("#fffdf8", { emissive: "#847377", side: T.DoubleSide });
  const tongue = skinMat("#f46974", { side: T.DoubleSide });
  function smile(u, t, offset) {
    const q = 2 * u - 1,
      x = smileWidth * q,
      f = 1 - q * q;
    const top = -0.209 - 0.032 * f,
      bottom = -0.21 - 0.145 * fullness * f ** 0.78;
    const y = mix(bottom, top, t) + 0.009 * q;
    return [x, y, shape(x, y) + offset];
  }
  const opening = grid(38, 12, (u, v) => smile(u, v, 0.004), mouth, face);
  const teeth = grid(
    34,
    5,
    (u, v) => smile(0.086 + 0.828 * u, 0.645 + 0.3 * v + 0.048 * (2 * u - 1) ** 2, 0.007),
    tooth,
    face,
  );
  const pink = grid(
    28,
    5,
    (u, v) => smile(0.178 + 0.644 * u, 0.025 + v * (0.05 + 0.24 * sin(u * PI)), 0.009),
    tongue,
    face,
  );
  const lip = line(
    face,
    lips,
    Array.from({ length: 29 }, (_, i) => smile(i / 28, 0, 0.005)),
    (t) => 0.001 + 0.006 * sin(PI * t),
  );
  // Mouth parts share one curved lip envelope, so the teeth, tongue and
  // smile stay registered against the cheeks as the jaw opens or closes.
  function mouthTarget(width, lift, curve, depth, bias) {
    return (x, y, z) => {
      const q = x / smileWidth,
        f = max(0, 1 - q * q);
      const originalTop = -0.209 - 0.032 * f + 0.009 * q;
      const originalHeight = 0.001 + 0.145 * fullness * f ** 0.78 - 0.032 * f;
      const alpha = (originalTop - y) / max(0.015, originalHeight);
      const nextX = x * width;
      const nextY =
        -0.209 + lift + bias * q - curve * f - alpha * (0.001 + depth * fullness * f ** 0.78);
      return [nextX, nextY, z + shape(nextX, nextY) - shape(x, y)];
    };
  }
  for (const piece of [opening, teeth, pink, lip]) {
    animate(piece, {
      think: mouthTarget(0.69, -0.044, 0.024, 0.015, 0.016),
      calm: mouthTarget(0.8, -0.035, 0.044, 0.017, 0.004),
      cheer: mouthTarget(1.23, 0.026, 0.038, 0.181, 0.002),
      joy: mouthTarget(1.1, 0.011, 0.037, 0.131, 0.011),
    });
  }
  if (freckles) {
    const dot = skinMat(skin.clone().multiply(c("#b06a48")), { roughness: 0.8 });
    const spots = [
      [0.2, -0.128, 1],
      [0.262, -0.15, 0.8],
      [0.318, -0.126, 1],
      [0.232, -0.176, 0.9],
      [0.296, -0.184, 0.75],
      [0.354, -0.162, 0.8],
      [0, -0.062, 0.8],
      [0.052, -0.084, 0.7],
    ];
    for (const [x, y, k] of spots)
      for (const s of x ? [-1, 1] : [1])
        oval(face, dot, s * x, y, shape(x, y) - 0.001, 0.0115 * k, 0.0095 * k, 0.004);
  }
  if (look.style !== "bare") face.add(makeHair(look));
  let previous = null;
  return {
    pose(time, { think = 0, cheer = 0, calm = 0, joy = 0 } = {}) {
      const t = (time + 1.218) % 4.3;
      const ease = (v) => sat(v) ** 2 * (3 - 2 * sat(v));
      const blink = ease(1 - abs(t - 0.129) / 0.122);
      const scale = 1 / max(1, think + cheer + calm + joy);
      think *= scale;
      cheer *= scale;
      calm *= scale;
      joy *= scale;
      if (
        previous &&
        previous.think === think &&
        previous.calm === calm &&
        previous.cheer === cheer &&
        previous.joy === joy &&
        previous.blink === blink
      )
        return;
      const laugh = ease((cheer - 0.4) / 0.34);
      const shut = (1 - laugh) * max(blink, ease((calm - 0.29) / 0.42));
      const gaze = think * (1 - shut - laugh);
      const weights = {
        think,
        cheer,
        calm,
        joy,
        blink,
        laugh,
        shut,
        gaze,
        gazeArc: gaze * (1 - gaze),
      };
      previous = weights;
      for (const motion of motions) motion(weights);
      for (const eye of eyes) {
        const open = shut + laugh < 0.95;
        for (const part of eye.irisParts) part.visible = open;
        eye.white.visible = eye.lower.visible = eye.crease.visible = open;
      }
      teeth.visible = pink.visible = think + calm < 0.78;
    },
  };
}
