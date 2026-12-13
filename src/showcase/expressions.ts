// Hand-drawn hairstyles and facial details for the storybook proportions.
import { pens, sin, cos } from "./pens";
export function clouds(c: CanvasRenderingContext2D, hair: string, clock: number) {
  const { transform, end, oval } = pens(c);
  for (const i of [-1, 1]) {
    transform(31 * i, 1, sin(clock * 2) * 0.038 * i - 0.25 * i, i * 1.13, 1.18);
    oval(0, 0, 32, 43, hair);
    for (let j = 0; j < 52; j++) {
      const a = j * 2.4,
        r = Math.sqrt((j + 0.4) / 52);
      const x = 29 * cos(a) * r,
        y = 40 * sin(a) * r;
      oval(x, y, 7 + 2 * cos(j), 8 + sin(j), hair);
      oval(x - 1, y - 1, 6, 6, j % 4 ? "#120d1b22" : "#ffbf8d19");
      if (j % 2 === 0) {
        c.beginPath();
        c.arc(x, y, 5, 3.25, 5.6);
        c.strokeStyle = "#ffbc883b";
        c.lineWidth = 1.6;
        c.stroke();
      }
    }
    end();
  }
}
export function fringe(c: CanvasRenderingContext2D, hair: string) {
  const { p } = pens(c);
  p(
    "M-36 0 Q-49 -6 -46 -23 Q-39 -16 -34 -26 Q-39 -43 -21 -46 C-9 -58 11 -63 20 -45 C37 -46 44 -24 34 -1 Q23 -14 18 -25 C10 -34 1 -22 -6 -14 Q-22 1 -36 -10Z",
    hair,
  );
  p("M-44 -20 Q-33 -7 -20 -31 C-10 -48 7 -54 16 -35 Q2 -43 -12 -23 Q-32 -1 -44 -20Z", "#ffbe8552");
  p(
    "M-38 -28 Q-27 -24 -19 -39 Q-3 -60 12 -47 M22 -37 Q37 -35 34 -15 M-29 -9 Q-21 -6 -7 -22 Q5 -36 16 -30",
    null,
    "#ffd4a62e",
    3,
  );
  p(
    "M-46 -18 Q-30 -1 -16 -25 Q3 -51 18 -33 M-30 -27 Q-18 -52 -5 -49 M22 -32 Q27 -33 34 -16",
    null,
    "#1e0e1e60",
    2,
  );
}
export function iris(c: CanvasRenderingContext2D, i: number, eyes: number, face: number) {
  const { transform, end, oval, p, grad } = pens(c);
  transform(i * 13, 3, 0, i, eyes === 1 ? 0.81 : 1);
  oval(0, 1, 8.4, 8, "#fffbef");
  const x = face * i * 2 - 0.65;
  oval(x, 1, 5.8, 7.1, grad(-5, 7, "#1d1123", eyes === 2 ? "#3395ae" : "#b66b37"), "#331822", 0.8);
  oval(x, 0, 3.9, 5, "#201627");
  oval(x - 2 * i, -2, 2.1, 2.35, "#fff");
  oval(x + 2 * i, 4, 0.95, 0.95, "#fff9d2");
  p("M-8 0 C-6 -9 5 -10 9 -2 L11 -3", null, "#351e22", 2.1);
  end();
}
