import { pens, pi, sin, cos } from "../village/pens";

export function headphones(c: CanvasRenderingContext2D) {
  const { p, transform, end, box, oval, grad } = pens(c);
  const band = "M-42 4 C-54 -63 54 -63 42 4";
  p(band, null, "#2d225b", 9);
  p(band, null, "#23c8f6", 5);
  p("M-35 -27Q-24 -44 0 -43", null, "#a8faff", 2.3);
  for (const i of [-1, 1]) {
    transform(i * 40, 6, i * 0.12, i, 1);
    box(-7, -15, 16, 31, 7, "#201946", "#53479a", 1.4);
    box(-2, -13, 15, 26, 6, grad(-13, 13, "#62eaff", "#008dde", "#2559ad"), "#243161", 1.5);
    oval(6, 0, 5.8, 8.8, "#372570", "#94f6fc", 1);
    p("M4 3 L4 -5 L9 -3 L9 0 L6 -1 V4", null, "#ffe685", 1.7);
    oval(4, 4, 2.2, 2, "#ffe685");
    end();
  }
}

// These gestures meet in front of the body. Aim the two arm segments at the
// hands, bending at the elbows instead of stretching or hiding the forearms.
export function gesture(
  c: CanvasRenderingContext2D,
  pose: string,
  t: number,
  torso: number,
  head: number,
  skin: string,
  shirt: string,
  jacket: boolean,
) {
  const { transform, end, oval, p, grad } = pens(c);
  const beat = sin(pi * t);
  const amount = Math.min(1, beat * 1.45);
  const reach = amount * amount * (3 - 2 * amount);
  const wave = sin(2 * pi * t);
  const heart = pose === "Heart",
    peek = pose === "Peek",
    clap = pose === "Clap";
  const top = -24 * torso;
  const length = 14 * torso;
  for (const side of [-1, 1]) {
    const x = side * 19;
    const restX = side * 31,
      restY = top + length * 1.83;
    const goalX = heart
      ? side * 10
      : peek
        ? side * 13 * head
        : clap
          ? side * (23 - 16.8 * sin(t * pi * 2) ** 2)
          : 25 * wave + side * 13;
    const goalY = heart
      ? top + 12
      : peek
        ? -35 * torso - 25 * head
        : clap
          ? top + 8
          : top + 11 - 6 * cos(t * 4 * pi) - 3 * side * wave;
    const hx = restX + (goalX - restX) * reach + (peek ? side * 15 * sin(reach * pi) : 0);
    const hy = restY + (goalY - restY) * reach;
    const dx = hx - x,
      dy = hy - top;
    const span = Math.max(1, Math.hypot(dx, dy));
    const arc = Math.sqrt(Math.max(0, length ** 2 - (span / 2) ** 2));
    const ex = x + dx / 2 + side * (peek ? 0.8 : dy / span) * arc;
    const ey = top + dy / 2 + (peek ? 0.4 : (-side * dx) / span) * arc;
    const line = (ax: number, ay: number, bx: number, by: number, color: string, w: number) => {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(ax, ay);
      c.lineTo(bx, by);
      c.stroke();
    };
    const fabric = jacket ? "#f7e5b6" : shirt;
    line(x, top, ex, ey, "#54264a70", 13);
    line(x, top, ex, ey, skin, 11);
    const sx = x + 0.6 * (ex - x),
      sy = top + 0.6 * (ey - top);
    line(x, top, sx, sy, "#48214f77", 15);
    line(x, top, sx, sy, fabric, 13);
    line(ex, ey, hx, hy, "#54264a50", 12.5);
    line(ex, ey, hx, hy, jacket ? shirt : skin, 10.5);
    transform(hx, hy, heart ? side * 0.57 : peek ? side * 0.1 : 0, side, 1);
    oval(0, 0, peek ? 9 : 6.6, peek ? 11 : 8, skin, "#54264a66", 1.2);
    oval(-5, 1, 3, 4.7, skin);
    oval(0, 1, 6, 6, grad(-6, 7, "#fff1c733", "#8a353337"));
    if (heart && reach > 0.75) {
      p("M1 -4 Q0 -10 -6 -9", null, skin, 4.5);
      p("M-2 4 L-5 11", null, skin, 4.6);
    }
    end();
  }
  if (heart && reach > 0.75) {
    transform(0, top + 12, 0, (reach - 0.75) * 4);
    p(
      "M0 8 C-17 -4 -6 -12 0 -5 C6 -12 17 -4 0 8Z",
      grad(-8, 8, "#ff80a5", "#e22c55"),
      "#fff3da",
      1.4,
    );
    end();
  }
}
