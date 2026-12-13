import { byId, hairColours, skins, type Save } from "./model";
export const { sin, cos, PI: pi } = Math;
type Paint = string | CanvasGradient | null;
export function pens(c: CanvasRenderingContext2D) {
  const transform = (x: number, y: number, r = 0, sx = 1, sy = sx) => {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    c.scale(sx, sy);
  };
  const end = () => c.restore();
  function finish(f: Paint, s?: Paint, w = 1) {
    if (f) {
      c.fillStyle = f;
      c.fill();
    }
    if (s) {
      c.lineWidth = w;
      c.strokeStyle = s;
      c.stroke();
    }
  }
  function oval(x: number, y: number, w: number, h: number, f: Paint, s?: Paint, l?: number) {
    c.beginPath();
    c.ellipse(x, y, Math.abs(w), Math.abs(h), 0, 0, 2 * pi);
    finish(f, s, l);
  }
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    f: Paint,
    s?: Paint,
    l?: number,
  ) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    finish(f, s, l);
  }
  function p(d: string, f: Paint, s?: Paint, l = 1) {
    const v = new Path2D(d);
    if (f) {
      c.fillStyle = f;
      c.fill(v);
    }
    if (s) {
      c.lineWidth = l;
      c.strokeStyle = s;
      c.stroke(v);
    }
  }
  function grad(a: number, b: number, ...colors: string[]) {
    const g = c.createLinearGradient(0, a, 0, b);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function glint(x: number, y: number, s: number, colour: string) {
    transform(x, y, 0, s / 10);
    p("M0 -12 Q1 -2 9 0 Q1 1 0 12 Q-1 1 -9 0 Q-1 -2 0 -12", colour);
    end();
  }
  c.lineJoin = "round";
  c.lineCap = "round";
  return { transform, end, oval, box, p, grad, glint };
}
export function person(
  c: CanvasRenderingContext2D,
  save: Save,
  px: number,
  py: number,
  k: number,
  pose: string,
  t: number,
  clock: number,
  walk = 0,
  face = 0,
) {
  const { transform, end, oval, box, p, grad, glint } = pens(c);
  const { Tops: top, Shoes: shoe, Hats: hat, Extras: extra } = save.equipped;
  const coat = top === "plum",
    hair = hairColours[save.hair],
    light = skins[save.skin],
    skin = "#4b1e2790",
    shine = "#ffffff28",
    shirt = byId[top].color,
    seam = "#41184775";
  const pulse = sin(t * pi),
    beat = sin(6 * pi * t) * pulse,
    cycle = sin(t * 3 * pi) ** 2;
  const wave = ["Wave", "High five", "Follow me"].includes(pose) ? pulse : 0,
    jack = pose === "Jumping jacks" ? cycle : 0,
    frog = pose === "Frog hops" ? cycle : 0;
  const dance = ["Dance", "Laugh", "Cheer"].includes(pose) ? beat : 0,
    jump =
      pose === "Jump"
        ? 4 * t * (1 - t)
        : pose === "Hero"
          ? Math.max(0, sin(1.5 * pi * t))
          : frog * 0.68 + jack * 0.23;
  const throwing = ["Plane", "Throw", "Fetch", "Pass", "Bubbles", "Kite", "Water", "Kick"].includes(
    pose,
  )
    ? sin(Math.min(1, t * 3) * pi)
    : 0;
  const glide = pose === "Glide" ? pulse : 0,
    flip = pose === "Cartwheel" && !save.chair ? t * 2 * pi : 0,
    cheer = pose === "Cheer" ? pulse : 0;
  const turn =
    pose === "Spin" || pose === "Turn" || (pose === "Cartwheel" && save.chair)
      ? cos(2 * pi * t)
      : 1;
  const sit = pose === "Sit" || pose === "Read" ? pulse : 0,
    stretch = pose === "Stretch" ? pulse : 0,
    clap = pose === "Clap" ? cycle : 0;
  const blink = clock > 0 && clock % 4.8 > 4.66;
  if (["March", "Run", "Skip", "Moonwalk"].includes(pose))
    walk = sin(t * pi * (pose === "Run" ? 14 : 8)) * pulse;
  const swing = walk * 0.56,
    slump = pose === "Hero" ? Math.max(0, -sin(3 * pi * t - 2 * pi)) * (t > 2 / 3 ? 1 : 0) : 0;
  const bob =
    4 * Math.abs(walk) +
    7 * Math.abs(dance) +
    jump * 50 +
    glide * 36 -
    sit * 12 -
    slump * 14 +
    (pose === "Skip" ? Math.abs(walk) * 17 : 0) +
    1.2 * sin(clock * 3);
  transform(px, py, 0, k * Math.min(1.32, (c.canvas.height * 960) / (540 * c.canvas.width)), k);
  oval(0, 1, 40 - 10 * jump, 8 - jump * 2, "#68343343");
  transform(0, -bob - 61, flip, turn * (1 - 0.08 * Math.abs(face)), 1);
  transform(0, 61);
  if (extra === "wings") {
    for (const i of [-1, 1]) {
      transform(0, -53, 0, i, 1);
      p(
        "M14 -4 C38 -61 99 -44 53 -1 C86 26 30 47 14 -4Z",
        grad(-35, 37, "#ffe9f4", "#b89aff", "#84e4fc"),
        "#fff7f8",
        3,
      );
      glint(45, -14, 9, "#fffbec");
      end();
    }
  }
  if (extra === "bag") box(-31, -70, 62, 49, 13, "#1fbda9", "#226265", 3);
  if (top === "star")
    p("M-23 -58 Q-22 -20 -46 -7 Q-4 5 40 -6 Q15 -43 24 -58", "#c5324b", "#ffb437", 3);
  if (save.chair) {
    box(-34, -49, 68, 35, 8, "#304877");
    box(-40, -34, 78, 9, 4, "#161f46");
  }
  transform(
    0,
    -32,
    dance * 0.13 + face * 0.08 + stretch * 0.24 + (pose === "Think" ? -0.16 * pulse : 0),
  );
  for (const i of [-1, 1]) {
    const kick = pose === "Kick" && i === 1 ? sin(Math.min(1, t * 3) * pi) : 0;
    transform(
      11 * i,
      0,
      i * swing -
        dance * 0.45 -
        i * (jump * 0.61 + jack * 0.57 + sit * 0.94 + slump * 0.99 + glide * 0.38 + kick * 1.3),
    );
    box(-7, -5, 14, 21, 5, "#332d59");
    transform(0, 11, i * walk * 0.32 + 0.2 * jump);
    box(-6, -2, 12, 16, 4, "#44416d");
    box(-6, 8, 12, 6, 2, "#fff2cf");
    transform(0, 15, -i * swing * 0.76, i, 1);
    box(-8, -4, 23, 12, 6, "#863d40");
    box(-8, shoe === "boots" ? -11 : -6, 23, shoe === "boots" ? 17 : 11, 5, byId[shoe].color);
    box(-9, 2, 25, 5, 2, "#fff8dd");
    box(0, -4, 4, 5, 1, "#fff6de");
    if (shoe === "skate") {
      for (const xx of [-3, 10]) oval(xx, 6, 4, 4, "#343967", "#ffe168", 1.4);
    }
    end();
    end();
    end();
  }
  if (save.chair)
    for (const i of [-1, 1]) {
      transform(i * 28, 11, 0, 0.55, 1);
      oval(0, 0, 23, 23, "#7585e7", "#1c2047", 4);
      oval(0, 0, 16, 16, "#c0e6ff", "#fff", 2);
      transform(0, 0, clock * walk);
      p("M0 -16V16 M-16 0H16", null, "#35418c", 3);
      end();
      end();
    }
  for (const i of [-1, 1]) {
    if (pose === "Clap" || pose === "Think") continue;
    const h = i === 1 ? wave * (1.4 + 0.22 * sin(t * 8 * pi)) + throwing : 0;
    const lift =
      jack * 1.85 +
      stretch * 2 +
      glide * 1.26 +
      cheer * 1.45 +
      (pose === "Shrug" ? 0.84 * pulse : 0) +
      (flip ? pulse * 2 : 0);
    transform(
      20 * i,
      -24,
      -i * (0.28 + jump * 1.1 + h + lift + Math.abs(dance) * 0.95) - swing * 0.65 + dance * 0.45,
    );
    box(-7, -3, 14, 22, 6, seam);
    box(-6, -5, 12, 21, 5, coat ? "#f7e5b6" : shirt);
    transform(0, 14, -i * (0.13 + h * 0.66 + jump * 0.31 + Math.abs(dance) * 0.38));
    box(-5, -4, 11, 18, 5, coat ? shirt : light);
    oval(0, 13, 7, 8, light, skin, 1.4);
    oval(-i * 5, 10, 3, 4, light);
    end();
    end();
  }
  p(
    "M-13 -31 Q0 -37 13 -31 Q24 -29 20 -13 L21 2 Q2 7 -21 2 L-20 -13 Q-24 -30 -13 -31Z",
    shirt,
    seam,
    2.4,
  );
  p("M-19 -1 Q0 3 19 -1", null, coat ? "#f8dea9" : seam, 3);
  if (coat) {
    p("M-6 -31 L0 -20 6 -31 M0 -20 V1", null, "#f7e5b6", 2);
    glint(11, -16, 6, "#ffdb62");
    p("M-16 -12 L-10 -9", null, "#fffcda", 2);
  } else {
    p("M-12 -26 Q0 -15 12 -26", null, "#fff8c1", 4);
    glint(1, -13, 6, "#fff7ca");
  }
  if (top === "teal" || top === "jersey") {
    for (let i of [0, 1, 2]) box(-18, -19 + i * 7, 36, 3, 1, "#ffffffba");
  }
  if (top === "space") box(-15, -16, 30, 12, 3, "#83bbda");
  if (extra === "scarf") {
    box(-21, -34, 42, 12, 5, "#d6364d");
    box(8, -30, 10, 24, 3, "#f55a4b");
  }
  if (top === "coral") {
    p("M-14 -23 L-10 -9 M14 -23 L10 -9", null, "#fff8ee", 2);
    box(-13, -9, 26, 9, 4, "#ae3053");
  }
  transform(2 * face, -57, dance * 0.13 + wave * 0.11);
  if (save.style === 0) {
    for (let i of [-1, 1]) {
      transform(i * 34, -33, 0, 1.03);
      oval(0, 0, 19, 19, hair);
      for (let a = 0; a < 7; a++) oval(13 * cos(a * 0.898), 13 * sin(a * 0.898), 8, 8, hair);
      oval(-6, -11, 8, 4, shine);
      oval(6, -12, 4, 3, shine);
      p("M-9 14 L7 2", null, "#ffc032", 5);
      end();
    }
  }
  if (save.style === 3) box(-43, -29, 86, 71, 25, hair);
  if (save.style === 5)
    for (const i of [-1, 1])
      for (let a = 0; a < 6; a++) {
        oval(i * (32 + 3 * sin(a * 0.63)), 4 + a * 7, 8, 8, hair);
        if (a === 5) oval(i * 34, 36, 6, 5, "#ec6faa");
      }
  if (save.style !== 4) oval(0, -5, 38, 39, hair);

  for (let i of [-1, 1]) {
    oval(i * 34, 5, 8, 10, skin);
    oval(i * 35, 5, 5, 6, light);
  }
  box(-33, -29, 66, 61, 27, light, skin, 2);
  box(-31, -28, 62, 56, 24, light);
  const shade = c.createRadialGradient(-8, -5, 12, 0, 2, 34);
  shade.addColorStop(0, "#ffdda037");
  shade.addColorStop(0.78, "#ffe5b100");
  shade.addColorStop(1, "#782b2752");
  box(-32, -28, 64, 59, 26, shade);
  transform(6 * face, 0);
  for (let i of [-1, 1]) {
    oval(i * 21, 13, 7, 3.5, "#da544a70");
    if (blink || ((pose === "Dance" || pose === "Laugh") && pulse > 0.35)) {
      transform(i * 13, 4);
      p("M-5 1 Q0 -5 5 1", null, "#352139", 3);
      end();
    } else {
      oval(i * 13, 4, 4.4, save.eyes === 1 ? 5 : 6.6, save.eyes === 2 ? "#264d63" : "#2d1a2d");
      oval(i * 13 + 1.4, 1.6, 1.6, 2, "#fff");
    }
    transform(i * 14, -6, -0.09 * i);
    p("M-5 0 Q-1 -3 4 0", null, hair, 2.5);
    end();
  }
  if (save.glasses) {
    for (let i of [-1, 1]) oval(i * 14, 5, 11.8, 10, "#ffffff21", "#241f4c", 2.8);
    p("M-3 4 H3", null, "#241f4c", 3);
  }
  if (pose === "Surprise" && pulse > 0.4) oval(0, 19, 5, 6, "#622138");
  else {
    p("M-8 14 Q0 18 8 14 Q7 23 0 23 Q-7 23 -8 14Z", "#6f2937");
    p("M-5 15.5 Q0 17.5 5 15.5", null, "#fff2d3", 2.6);
    oval(0, 21, 3.8, 1.7, "#ff8490");
  }
  end();
  if (save.style === 0 || save.style === 1) {
    for (let i = 0; i < 6; i++) {
      let X = -30 + i * 12,
        Y = -20 - 8 * sin(i * 0.628);
      oval(X, Y, 10.7, 11.6, hair);
      oval(X - 2, Y - 4, 4, 2.5, shine);
    }
  } else if (save.style !== 4) {
    p("M-34 0 Q-46 -43 0 -45 Q40 -41 34 -4 Q22 -12 15 -23 Q-1 -10 -34 0Z", hair);
    p("M-25 -16 Q-22 -29 0 -34", null, shine, 5);
  }
  const hue = byId[hat].color;
  if (hat === "cap" || hat === "beanie") {
    box(-39, -51, 78, 35, 19, hue, "#48225399", 2);
    box(-41, -26, hat === "cap" ? 94 : 82, 12, 6, hat === "cap" ? "#2843ae" : "#ffb644");
    oval(0, -52, hat === "cap" ? 6 : 11, hat === "cap" ? 4 : 11, "#ffda62");
    glint(0, -36, 8, "#fff8de");
  }
  if (hat === "crown")
    p(
      "M-30 -23 L-38 -54 -15 -40 0 -62 15 -40 38 -54 30 -23Z",
      grad(-60, -24, "#ffe777", "#efa716"),
      "#fff3ae",
      3,
    );
  if (hat === "cat")
    for (const i of [-1, 1]) {
      transform(i * 25, -35, 0, i, 1);
      p("M-15 1 L10 -24 17 11Z", "#c26691", "#5f306e", 5);
      end();
    }
  if (hat === "chef") {
    box(-32, -56, 64, 32, 8, hue);
    for (const i of [-1, 0, 1]) oval(i * 23, -53 - 7 * (1 - Math.abs(i)), 21, 17, hue);
  }
  if (extra === "bow") {
    for (const i of [-1, 1]) oval(27 + 10 * i, -25, 11, 13, "#ff619e", "#ce3566", 2);
    oval(27, -25, 7, 7, "#ffb881");
  }
  end();
  if (pose === "Read" && pulse > 0.2)
    p("M-26 -20L0 -13 26 -20V5L0 11 -26 5Z", "#52baa8", "#fffad3", 3);
  if (pose === "Clap" || pose === "Think") {
    for (const i of [-1, 1]) {
      const xx = i * (21 - 14 * clap);
      const yy = -10 - (pose === "Think" ? pulse * 13 : 0);
      c.beginPath();
      c.moveTo(i * 21, -15);
      c.lineTo(xx, yy);
      c.lineWidth = 11;
      c.strokeStyle = light;
      c.stroke();
      oval(xx, yy, 8, 8, light, skin, 1);
    }
  }
  end();
  end();
  end();
  end();
}
