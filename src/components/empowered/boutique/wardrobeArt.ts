import { pens, pi } from "../village/pens";
import { byId } from "@/services/outfit";
export const isDress = (id: string) => id === "petal" || id === "moon";
export const isFlight = (id: string) => id === "pilot" || id === "nova";
export const hasHood = (id: string) => id === "kitty" || id === "dino";
export const longSleeves = (id: string) => hasHood(id) || isFlight(id) || id === "race";
function flower(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  col = "#fffbe8",
  centre = "#ffbe26",
) {
  const { transform, end, oval } = pens(c);
  transform(x, y, 0.18, scale);
  for (let j = 0; j < 5; j++) {
    transform(0, 0, (2 * pi * j) / 5);
    oval(0, -3.2, 2.4, 3, col);
    end();
  }
  oval(0, 0, 2, 2, centre);
  end();
}
export function star(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  col = "#fff8c1",
) {
  const { transform, end, p } = pens(c);
  transform(x, y, 0.18, scale);
  p("M0 -10 L3 -4 10 -3 5 2 6 9 0 6 -6 9 -5 2 -10 -3 -3 -4Z", col, "#a84a4b66", 0.65);
  end();
}
export function jet(c: CanvasRenderingContext2D) {
  const { p, box, transform, oval, end, grad } = pens(c);
  box(-34, -29, 68, 37, 8, "#4a5173", "#252549", 2);
  for (const i of [-1, 1]) {
    transform(i * 33, -10, i * 0.13, i, 1);
    p(
      "M-10 19 Q-10 38 1 55 Q10 40 10 19Z",
      grad(18, 55, "#ff7520", "#ffdb2d", "#ffae17"),
      "#e46123",
      1,
    );
    p("M-6 20 Q-6 31 0 41 Q6 31 6 20Z", "#fff6a6");
    box(-10, 5, 20, 16, 4, "#485279", "#30365d", 2);
    p(
      "M-12 9V-19 Q-12 -34 0 -44 Q12 -34 12 -19 V9Z",
      grad(-27, 10, "#faffff", "#a7ccf3"),
      "#30365d",
      2,
    );
    p("M-12 -21 Q-12 -35 0 -44 Q12 -34 12 -21Z", "#f64b44", "#813441", 1.5);
    oval(0, -9, 7, 7, "#2b5183", "#fff", 1.2);
    oval(0, -9, 4.2, 4.2, "#40ddeb");
    box(-13, 3, 26, 8, 2, "#f64b44");
    p("M-5 -28L-2 -35", null, "#fff8", 2);
    end();
  }
}
export function goggles(c: CanvasRenderingContext2D) {
  const { p, oval, box, grad, transform, end } = pens(c);
  box(-38, -32, 76, 10, 4, "#8e4b20", "#4b2733", 1);
  for (const i of [-1, 1]) {
    transform(i * 15, -27, 0.06 * i);
    oval(0, 0, 15.2, 11.7, "#fba738", "#50253b", 1.9);
    oval(0, 0, 12, 9, grad(-9, 8, "#afdffe", "#3063ac", "#213566"), "#edffff", 1.4);
    p("M-7 -2 Q-1 -7 3 -4", null, "#dff4ff", 1.9);
    end();
  }
}
export function wreath(c: CanvasRenderingContext2D) {
  const { p, oval } = pens(c);
  p("M-36 -17 Q-12 -42 36 -17", null, "#158259", 4);
  for (let i = -3; i <= 3; i++) {
    const x = 10.6 * i,
      y = -29 + 1.1 * i * i;
    oval(x + 4, y - 4, 3, 5, "#4bbc69");
    flower(
      c,
      x,
      y,
      i === 0 ? 1.55 : 1.13,
      i % 2 === 0 ? "#ff5799" : "#fff3d6",
      i % 2 === 0 ? "#ffdf3f" : "#ffac20",
    );
  }
}
export function dress(c: CanvasRenderingContext2D, id: string) {
  const { p, box, grad, transform, end, oval, glint } = pens(c);
  const pink = id === "petal";
  const hem = pink ? "#b32560" : "#4e2e9b";
  const base = pink ? "#fb5597" : "#7541ce";
  const high = pink ? "#ffbfdf" : "#c4adff";
  const trim = pink ? "#fff3dc" : "#ffdb68";
  for (const side of [-1, 1]) {
    transform(0, 0, 0, side, 1);
    p("M10 -31 C16 -36 29 -31 27 -21 L21 -17 12 -19Z", grad(-34, -17, high, base), hem, 1);
    p("M20 -17 L27 -20", null, trim, 1.7);
    end();
  }
  p(
    "M-12 -32 Q0 -19 12 -32 Q21 -29 19 -23 L15 -9 Q0 0 -15 -9 L-19 -23 Q-21 -29 -12 -32Z",
    grad(-32, -9, high, base),
    hem,
    1.4,
  );
  p("M-12 -31 Q0 -17 12 -31", null, trim, 2.2);
  const shape = "M-15 -9 L-32 13 Q-21 19 -13 16 Q-6 21 5 18 Q16 21 22 16 Q28 17 32 13 L15 -9Z";
  p(shape, grad(-9, 18, high, base, hem), hem, 1.2);
  p("M-15 -9 L-30 11 Q-16 17 0 14 Q16 17 30 11 L15 -9Z", grad(-9, 15, base, high), base, 1);
  p(
    "M-9 -9 L-17 13 L-13 14Z M10 -9L17 13 L13 14Z M-3 -9 L-7 14 L-3 14Z M3 -9 L7 14 L3 14Z",
    hem + "46",
  );
  p("M-31 12 Q-16 18 0 15 Q16 18 31 12", null, trim, 1.6);
  for (let i = -2; i <= 2; i++) {
    const x = i * 10,
      y = i % 2 === 0 ? 6 : 1;
    if (pink) flower(c, x, y, 0.51);
    else star(c, x, y, 0.32, trim);
  }
  if (!pink) {
    p("M-1 -25C-12 -24 -5 -11 4 -19Q-3 -19 -1 -25Z", trim);
    glint(4, -24, 2.8, trim);
  } else flower(c, 0, -19, 0.77);
  box(-16, -12, 32, 5, 1.5, trim, hem, 0.8);
  p(
    "M0 -10L-7 -14 Q-10 -10 -7 -6L0 -10L7 -14Q10 -10 7 -6Z",
    pink ? "#e6356d" : "#f7aa27",
    hem,
    0.75,
  );
  oval(0, -10, 2.5, 2.5, "#fff5cc", hem, 0.65);
}
export function details(c: CanvasRenderingContext2D, id: string) {
  const { p, box, grad, transform, end, oval, glint } = pens(c);
  if (isFlight(id)) {
    const sky = id === "pilot";
    const trim = sky ? "#ffb630" : "#ffd8ee";
    const seam = sky ? "#162953" : "#4c2287";
    p("M-20 -4 Q0 0 20 -4 L21 2 Q0 7 -21 2Z", seam);
    p("M-20 -1 Q0 3 20 -1", null, trim, 1.6);
    p("M-10 -32 L0 -18 10 -32Z", sky ? "#ffb52c" : "#fff0dd");
    p("M-12 -31 L0 -19 12 -31", null, seam, 4);
    p("M-12 -31 L0 -20 12 -31", null, trim, 1.5);
    p("M0 -20 V3", null, "#fff3c8", 1.3);
    box(-1.5, -18, 3, 4, 0.6, "#ffba2e");
    for (const s of [-1, 1]) {
      transform(0, 0, 0, s, 1);
      p("M9 -6 L16 -10", null, seam, 2.8);
      p("M9 -7 L16 -11", null, "#fff6db", 1.35);
      end();
    }
    if (sky) {
      p("M2 -19 L18 -25 11 -12 8 -17Z", "#ffe456", "#e08c20", 0.6);
      p("M8 -17 L18 -25 9 -15 7 -13Z", "#dc7629");
      p("M-16 -20H-5 M-14 -17H-7", null, trim, 1.6);
      star(c, -10.5, -20, 0.36, "#fff8e3");
    } else {
      star(c, 10, -19, 0.68, "#ffda55");
      glint(-11, -20, 4, "#fff6ce");
      glint(-6, -14, 2, "#ffd4ea");
    }
  } else if (hasHood(id)) {
    const green = id === "dino";
    const dark = green ? "#126347" : "#b93679";
    p("M-15 -30 L-11 -16 M15 -30 L11 -16", null, "#fff5dc", 1.65);
    box(-14, -9, 28, 9, 3.5, dark);
    p("M-13 -6L-9 -9H9L13 -6", null, "#fffa", 1);
    if (green) {
      p(
        "M-9 -14L-12 -21 -8 -20 -8 -25 -3 -22 1 -27 4 -22 Q13 -24 11 -15 Q10 -11 4 -12 L-4 -12Z",
        "#c8f773",
        "#166157",
        1,
      );
      oval(4, -19, 1.6, 1.6, "#15383e");
      p("M5 -15H10", null, "#237051", 1.2);
      p("M6 -15 L7 -12 8 -15Z", "white");
    } else {
      p(
        "M-9 -18L-8 -25 -3 -22Q0 -23 3 -22L8 -25 9 -18Q8 -11 0 -11Q-8 -11 -9 -18",
        "#fff4e7",
        "#963057",
        1,
      );
      for (const i of [-1, 1]) oval(i * 4, -18, 1.1, 1.6, "#592640");
      oval(0, -16, 1.2, 1, "#f45f80");
    }
  } else if (id === "jersey") {
    p("M-14 -29 L0 -22 14 -29", null, "#fff6df", 2.4);
    p("M-7 -19 H7 L-1 -5H-6L1 -15H-7Z", "#fffdf1", "#132865", 0.8);
    star(c, 13, -19, 0.35, "#ffdc55");
    for (const i of [-1, 1]) box(17 * i - 1, -18, 2.4, 16, 1, "#ffcf25");
  } else if (id === "race") {
    box(-15, -31, 11, 32, 1, "#ffece2");
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 2; j++)
        if ((i + j) % 2 === 0) box(-15 + j * 5.5, -31 + i * 5.4, 5.55, 5.4, 0, "#1d2537");
    p("M0 -28V0", null, "#432338", 1.5);
    p("M9 -23 L4 -13 H9L6 -5 17 -17H11L15 -23Z", "#ffe841", "#a94026", 0.6);
    p("M-20 -1 Q0 2 20 -1", null, "#202539", 3);
  }
}
export function bands(c: CanvasRenderingContext2D, id: string, side: number) {
  const { p, box, glint, transform, end } = pens(c);
  if (isFlight(id)) {
    box(-6, 5, 12, 3, 0.2, byId[id].color);
    box(-6, 9, 12, 2, 0.2, id === "pilot" ? "#f6ab33" : "#ffa9d0");
  } else if (id === "jersey") {
    box(-6, 8, 12, 2, 0.4, "#fff");
    box(-6, 12, 12, 1.5, 0.4, "#ffdf4e");
  } else if (id === "dino") {
    transform(0, 0, 0, side, 1);
    p("M5 -3 L10 -2 5 3 11 6 5 10 10 13 5 15Z", "#bcf064", "#216645", 0.7);
    end();
  } else if (id === "kitty") glint(0, 6, 4, "#fff0cb");
  else if (id === "race") {
    box(-6, 1, 12, 5, 0.8, "#1b2c44");
    box(-6, 9, 12, 2, 0.3, "#ffe053");
  }
}
export function drawShoe(c: CanvasRenderingContext2D, id: string) {
  const { p, oval, box, grad, glint } = pens(c);
  if (id === "blush") {
    p("M4 -5L-1 -10 Q-3 -6 0 -4L4 -5 9 -9 Q12 -4 8 -3Z", "#ffa5e2", "#912150", 0.8);
    oval(4, -5, 1.8, 1.8, "#fff1ab");
  }
  if (id === "bolt") p("M-6 -1 L1 -5 -1 -2 7 -3 -2 2 -1 -1Z", "#ffdc43");
  if (id === "violet") {
    box(-8, -10, 15, 10, 2, "#8c60da");
    star(c, 0, -5, 0.45, "#ffec70");
  }
}
export function hood(c: CanvasRenderingContext2D, id: string) {
  const { p, grad, transform, end } = pens(c);
  if (id === "kitty") {
    for (const s of [-1, 1]) {
      transform(0, 0, 0, s, 1);
      p("M9 -44 L16 -53 19 -37Z", "#f571a6", "#983a69", 1.2);
      p("M11 -43 L15 -49 17 -39Z", "#fff7e4");
      end();
    }
  }
  if (id === "dino")
    p("M-13 -40L-10 -51 -4 -47 0 -55 6 -46 13 -50 16 -37Z", "#b5de4c", "#266b56", 1.1);
  p("M-18 -32 Q-22 -50 -4 -47 Q20 -50 18 -32Z", byId[id].color, "#57254390", 1.6);
  p("M-13 -35Q-11 -45 0 -43 Q14 -43 13 -35Z", "#39163166");
}
