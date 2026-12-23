import { pens, cos, sin } from "../village/pens";
import { irisColours } from "@/services/outfit";

// Styles are fixed to the scalp. Back layers live to the sides of the neck.
export function hairBack(c: CanvasRenderingContext2D, id: number, col: string) {
  const { p, box, oval, transform, end } = pens(c);
  if (id === 15) {
    oval(23, -33, 11, 9, "#ffbc52");
    p("M25 -35 C59 -49 50 16 60 29 Q39 34 33 8 Q26 -14 25 -35", col);
    p("M34 -29 Q46 -21 48 9", null, "#fff5d840", 3);
  }
  if (id === 16) {
    oval(0, -45, 22, 18, col);
    oval(-4, -48, 17, 13, col);
    p("M-18 -46Q-13 -61 5 -57", null, "#fff3ca38", 4);
    box(-19, -39, 38, 6, 3, "#47bdbc");
  }
  if (id === 17 || id === 18)
    for (const i of [-1, 1]) {
      transform(0, 0, 0, i, 1);
      if (id === 17) {
        p("M15 -33 Q41 -39 41 -2 C39 18 57 30 49 51 Q30 47 19 36 L20 12Z", col);
        p("M33 -13 C32 19 48 20 44 42 M34 26 Q34 35 39 39", null, "#ffffff36", 3);
      } else
        for (let j = 0; j < 4; j++) {
          const x = 24 + j * 6,
            y = 29 + sin(j * 2) * 9;
          transform(x, -18, -0.03 * j);
          box(-4, -1, 8, y + 23, 4, col, "#33173145", 0.9);
          p("M-2 4V" + (y + 14), null, "#fdd7bd38", 1.4);
          if (j === 1 || j === 3) box(-4, y + 8, 8, 5, 1, "#ffc753");
          end();
        }
      end();
    }
}

export function hairTop(c: CanvasRenderingContext2D, id: number, col: string) {
  const { transform, end, p, oval, box, grad } = pens(c);
  const shine = "#fff4df40";
  if (id === 8 || id === 12 || id === 13) {
    p("M-35 1 Q-40 -45 0 -40 Q40 -44 35 1 L28 -15 Q20 -24 0 -22 Q-24 -23 -28 -15Z", col);
    p("M-34 -18L-32 2L-25 -16M34 -18L32 2L25 -16", grad(-20, 1, "#fff1ee10", "#f8cca88c"));
    if (id === 13) {
      box(-32, -53, 64, 32, 9, col);
      for (let j = 0; j < 14; j++) oval(-29 + 4.45 * j, -48 + 2 * cos(j), 4.1, 5, col);
      p("M-27 -45 Q-12 -50 1 -47", null, shine, 3);
    }
    if (id === 8) {
      for (let n = 0; n < 3; n++) {
        transform(0, -3 - n * 5);
        p("M-23 -23 Q-9 -32 4 -27 Q13 -24 22 -27", null, shine, 2);
        end();
      }
      p("M22 -20L31 -28", null, "#ffe3b795", 1.9);
    }
    if (id === 12)
      for (let n = 0; n < 67; n++) {
        const x = ((n * 23) % 59) - 29;
        oval(x, -26 - ((n * 7) % 11) * (1 - (x * x) / 950), 0.85, 1.2, n % 2 ? shine : "#28101d45");
      }
  } else if (id === 9) {
    for (let n = 0; n < 30; n++) {
      const a = n * 2.4,
        r = Math.sqrt(n / 30);
      const x = 32 * cos(a) * r,
        y = -34 + 14 * sin(a) * r + (5 * Math.abs(x)) / 32;
      oval(x, y, 8, 7, col);
      oval(x - 2, y - 2, 3, 2, shine);
      oval(x + 1, y + 2, 4, 3, "#180c1826");
    }
  } else if (id === 10) {
    p(
      "M-31 -8 Q-44 -28 -19 -40 Q-24 -48 -20 -55 Q-8 -44 4 -54 Q34 -64 35 -41 Q35 -21 18 -18 Q5 -33 -17 -22Z",
      col,
    );
    p(
      "M-22 -28 Q-9 -42 8 -41 Q23 -40 25 -50 M-12 -30 Q2 -37 15 -32 Q26 -32 29 -40",
      null,
      shine,
      3.4,
    );
  } else if (id === 11) {
    for (let j = 0; j < 10; j++) {
      transform(-32 + 7 * j, -36 - 6 * sin(j * 0.35), 0.12 - 0.12 * (j % 4));
      const L = 16 + 8 * cos(j * 2);
      box(-4, -2, 9, L + 7, 4.5, col, "#2212244d", 1.5);
      for (let k = 0; k < L; k += 6) {
        transform(0, k);
        p("M-2 0L2 3", null, shine, 1.5);
        end();
      }
      end();
    }
  } else if (id === 14) {
    p("M-35 -4 Q-43 -45 5 -46 Q22 -49 18 -31 Q-13 -12 -32 -12Z", col);
    p("M20 -32 Q22 -39 18 -42 M-26 -17 Q0 -28 10 -36 M-29 -23 Q-8 -36 2 -36", null, shine, 2.8);
  } else if (id === 19) {
    p(
      "M-34 -9 Q-50 -15 -32 -31 Q-31 -47 -8 -41 Q5 -55 20 -37 Q39 -39 35 -9 L19 -23 Q7 -13 0 -14 L6 -23 Q-20 -9 -27 -14 L-20 -22Z",
      col,
    );
    p("M-27 -25 Q-7 -41 4 -37 M16 -30 L27 -21", null, shine, 3);
  } else {
    p("M-36 -1 Q-42 -42 0 -44 Q44 -44 36 -1 Q27 -18 0 -27 Q-29 -17 -36 -1", col);
    p("M-25 -20 Q-21 -29 -7 -34 M23 -21 Q21 -29 8 -34", null, shine, 3);
  }
}

export function eyes(
  c: CanvasRenderingContext2D,
  side: number,
  shape: number,
  hue: number,
  face: number,
) {
  const { transform, end, p, oval, grad } = pens(c);
  // The lid determines the shape. Colour and gaze stay independent.
  const forms = [
    ["M-8 0 C-8 -10 8 -10 8 0", "C8 10 -8 10 -8 0", 0, 1],
    ["M-9 0 Q-1 -11 10 0", "Q0 10 -9 0", -0.06, 1],
    ["M-9 0 C-9 -12 9 -12 9 0", "C9 11 -9 11 -9 0", 0, 1.12],
    ["M-9 0 Q-3 -9 10 -1", "Q4 9 -9 0", -0.105, 0.97],
    ["M-9 0 C-7 -7 8 -8 9 2", "Q-2 11 -9 0", 0.1, 0.94],
    ["M-9 0 Q1 -5 9 0", "C6 6 -7 6 -9 0", -0.04, 0.9],
  ] as const;
  const [upper, bottom, angle, size] = forms[shape] ?? forms[0];
  transform(13 * side, 3.7, angle * side, side, 1);
  const path = new Path2D(upper + " " + bottom + "Z");
  c.fillStyle = "#fffef8";
  c.fill(path);
  c.save();
  c.clip(path);
  const x = face * side * 1.5 - 0.4;
  oval(
    x,
    0,
    5.55 * size,
    6.7 * size,
    grad(-4, 6, "#271626", irisColours[hue] ?? irisColours[0]),
    "#2b1724",
    0.65,
  );
  oval(x, -0.4, 3.25 * size, 4.3 * size, "#21162a");
  oval(x - 1.8 * side, -1.9, 1.8, 1.9, "#fff");
  oval(x + 2 * side, 2, 0.86, 0.86, "#ffefca");
  c.restore();
  p(upper, null, "#321d26", 1.65);
  if (shape === 3) p("M7 -2 Q9 -1 11 -3", null, "#321d26", 1.4);
  if (shape === 5) p("M-6 -4 Q0 -7 7 -4", null, "#38181b96", 1.35);
  end();
}

// Each side is an illuminated book cover with three layers of gilded pages.
export function storyWings(c: CanvasRenderingContext2D, open: number) {
  const { transform, end, p, glint, oval, grad } = pens(c);
  for (const side of [-1, 1]) {
    transform(0, -52, -side * open * 0.1, side, 1);
    const gold = grad(-65, 41, "#fff7b8", "#ffc354", "#af581d", "#ffd980");
    p(
      "M10 13 Q29 -49 86 -62 L80 -16 Q82 18 43 36 L29 51 Q13 44 10 13Z",
      grad(-58, 44, "#212060", "#314ac5", "#491b76"),
      gold,
      4,
    );
    p(
      "M17 21 Q26 -38 80 -68 L73 -22 Q69 9 29 34Z",
      grad(-67, 17, "#fff9c7", "#ffb949", "#fffce2"),
      "#c87524",
      2,
    );
    p(
      "M16 23 Q36 -45 69 -65 Q68 -23 64 -19 Q68 6 17 26Z",
      grad(-60, 32, "#6ef9ff", "#438bff", "#7338d2"),
      "#fff4ac",
      2,
    );
    p(
      "M29 16 Q36 -15 60 -45 Q55 -4 29 16 M31 28 Q72 -5 78 -7 Q72 20 31 28Z",
      grad(-46, 27, "#eefbff", "#7ef7f1", "#3d49c7"),
      "#ffe294",
      1.6,
    );
    p("M21 21 Q36 32 70 14 Q45 44 21 36Z", "#7749bf", gold, 2);
    p("M26 31 Q40 30 55 25 M37 -12L48 -28L58 -13L60 -35", null, "#ffdf918a", 1.3);
    for (const [x, y, r] of [
      [51, -27, 9],
      [36, 1, 5],
      [63, -9, 5],
      [82, -32, 4],
      [44, 26, 4],
    ])
      glint(x, y, r, "#fff4bb");
    oval(38, 40, 5, 7, "#22cad9", "#ffd777", 2);
    end();
  }
}
