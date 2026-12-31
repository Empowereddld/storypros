import { pens } from "../village/pens";

export function braidBack(c: CanvasRenderingContext2D, id: number, col: string) {
  const { transform, end, oval, box, p } = pens(c);
  if (id !== 20) return;
  for (const side of [-1, 1]) {
    transform(0, 0, 0, side, 1);
    // Two staggered plaits curve around each ear.
    for (const outer of [true, false]) {
      const x = outer ? 38 : 29;
      const count = outer ? 10 : 12;
      transform(x, -10, outer ? -0.075 : 0.075);
      box(-3.3, 0, 6.6, count * 3.8, 3, col);
      for (let n = 0; n < count; n++) {
        transform(0, n * 3.8, 0, n % 2 ? -1 : 1, 1);
        p("M-3 -2 Q-6 .6 -1 3 L2 4 Q5 1 2 0Z", col, "#170f223f", 0.85);
        p("M-2 -.3 Q-2 1 1 2", null, "#ffedda3e", 1.1);
        end();
      }
      const tip = count * 3.8;
      oval(0, tip + 6, 2.8, 4, col);
      box(-4, tip, 8, 4, 1.7, "#ffbe38", "#8f461561", 0.7);
      box(-4, tip + 3.5, 8, 4, 1.7, "#9571e8", "#5226744a", 0.7);
      p(`M-2 ${tip + 1}v1 M-2 ${tip + 4.6}v1`, null, "#ffffffb0", 1.2);
      end();
    }
    end();
  }
}

export function braidTop(c: CanvasRenderingContext2D, id: number, col: string, skin = "#e1ac86") {
  const { transform, end, oval, p } = pens(c);
  if (id === 20) {
    p("M-35 -1 Q-41 -44 0 -44 Q41 -44 35 -1 L30 -9 Q24 -25 0 -23 Q-24 -25 -30 -9Z", col);
    // The rows follow the curve of the head, parting outwards at the temples.
    for (const side of [-1, 1]) {
      transform(0, 0, 0, side, 1);
      for (const [x, y, cx, cy, tx, ty, count] of [
        [6, -25, 6, -39, 11, -41, 5],
        [17, -24, 19, -34, 24, -36, 4],
        [27, -17, 30, -25, 33, -26, 3],
      ]) {
        for (let j = count; j >= 0; j--) {
          const t = j / count,
            s = 1 - t;
          const size = 1 - 0.24 * t;
          transform(
            s * s * x + 2 * t * s * cx + t * t * tx,
            s * s * y + 2 * t * s * cy + t * t * ty,
            Math.atan2(s * (cx - x) + t * (tx - cx), s * (y - cy) + t * (cy - ty)),
            size,
          );
          oval(0, 0, 4.7, 3.5, col);
          p("M-4 -1Q-2 1 0 2Q3 1 4 -1", null, "#10061882", 1.35);
          p("M-3 -1L-.5 .5 M2 -.5L3 -1.5", null, "#fff1dc4d", 1.2);
          end();
        }
      }
      c.save();
      c.globalAlpha *= 0.7;
      p("M11 -23 Q12 -36 18 -40 M22 -20 Q25 -29 29 -32", null, skin, 1.65);
      c.restore();
      end();
    }
    p("M0 -23 Q-1 -32 1 -44", null, skin, 1.45);
  } else if (id === 11) {
    // Layer the front twists over the sides with a loose, rounded fringe.
    const twist = (x: number, y: number, tilt: number, turns: number) => {
      transform(x, y, tilt);
      for (let j = 0; j < turns; j++) {
        const scale = 1 - 0.37 * (j / turns) ** 2;
        transform(1.25 * Math.sin(j * 2.4 + x), j * 5.25, 0, scale);
        p("M-5 -4 Q-8 -1 -4 2 Q-1 5 4 5 Q8 2 5 -2 Q2 -5 -1 -5Z", col, "#1a0d2177", 1);
        p("M-4 -2Q-3 1 2 2", null, "#fff0de41", 1.9);
        p("M-3 2Q0 5 4 4", null, "#1608174d", 1.5);
        end();
      }
      end();
    };
    for (const side of [-1, 1]) {
      transform(0, 0, 0, side, 1);
      twist(35, -24, -0.12, 8);
      twist(24, -36, -0.32, side === 1 ? 8 : 7);
      twist(15, -43, -0.46, 6);
      end();
    }
    twist(-12, -44, 0.23, 5);
    twist(-2, -46, 0.32, 6);
    twist(7, -46, -0.25, 5);
    twist(5, -39, 0.21, 5);
  }
}
