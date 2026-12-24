import { pens, pi, sin } from "../village/pens";

// Keep each mark fixed to a point along the walk. A long walk reveals more
// marks, never a faster stream. The same art is used on the shop swatches.
export function trail(
  c: CanvasRenderingContext2D,
  id: string,
  x: number,
  y: number,
  dx: number,
  dy: number,
  size: number,
  sample = false,
) {
  const distance = Math.hypot(dx, dy);
  if (id === "plain" || size <= 0 || distance < 0.01) return;
  const { transform, end, oval, p, grad, glint } = pens(c);
  const ux = dx / distance,
    uy = dy / distance;
  const reach = Math.min(176, distance / size);
  const start = sample ? 0 : 9;
  if (reach <= start) return;
  transform(x, y, 0, size);
  const alpha = c.globalAlpha;
  const point = (d: number) => {
    const f = d / 176;
    return {
      x: ux * d - uy * sin(f * 1.25 * pi) * 45,
      y: uy * d - (sample ? 32 : 18) * sin(f * pi) - f * (sample ? 22 : 11),
    };
  };
  if (id === "rainbow") {
    const colours = ["#f34874", "#ff922d", "#ffe557", "#33d691", "#249bea", "#9356e7"];
    // Each band is one tapered ribbon, even on a long walk.
    const count = Math.ceil((reach - start) / 6);
    const bands = Array.from({ length: count + 1 }, (_, n) => {
      const d = start + ((reach - start) * n) / count;
      return { ...point(d), taper: (sample ? 1.55 : 0.98) * (1 - (0.63 * d) / 176) };
    });
    c.globalAlpha = alpha * (sample ? 1 : 0.92 * Math.min(1, (reach - start) / 30));
    colours.forEach((color, j) => {
      const edge = (n: number, edgeIndex: number) => {
        const q = bands[n];
        const r = edgeIndex * q.taper;
        c.lineTo(q.x - uy * r, q.y + ux * r);
      };
      c.beginPath();
      for (let n = 0; n <= count; n++) edge(n, (j - 3) * 5.1 - 0.55);
      for (let n = count; n >= 0; n--) edge(n, (j - 2) * 5.1 + 0.55);
      c.closePath();
      c.fillStyle = color;
      c.fill();
    });
    for (const d of [36, 111, 142]) {
      if (d > reach - 8) continue;
      const z = point(d);
      glint(z.x, z.y - 6, d === 36 ? 10 : 7, "#fffff4");
    }
  } else {
    const spacing = sample ? 39 : 29;
    const path = distance / size;
    const offset = sample ? 9 : path % spacing;
    for (let d = offset; d <= reach; d += spacing) {
      const i = Math.round((path - d) / spacing);
      const f = d / 176;
      const mark = point(d);
      const side = i % 2 === 0 ? 1 : -1;
      const k = (sample ? 1.8 : 1.12) * (1.1 - 0.55 * f);
      const drift = side * (sample ? 16 : 10);
      c.globalAlpha = alpha * (sample ? 1 : Math.min(1, (176 - d) / 48, d / 16));
      transform(mark.x - drift * uy, mark.y + drift * ux, 0.22 * sin(i * 2.6), k);
      if (id === "planes") {
        p("M-17 -4 L15 -13 2 15 -4 3 Z", "#ffc029", "#fffceb", 2.0);
        p("M-4 3L15 -13 -1 6 -5 11Z", "#cb6414");
        p("M-17 -4 L15 -13 -4 3Z", "#ffe372");
      } else if (id === "sparkle") {
        p(
          "M0 -14 L4 -5 L14 -4 L7 3 L9 13 L0 8 L-9 13 L-7 3 L-14 -4 L-4 -5Z",
          grad(-11, 12, "#fff598", "#ffc322", "#ff9128"),
          "#fffbea",
          1.7,
        );
        p("M-7 -3 L-2 -4 L0 -9", null, "#fff", 2);
        glint(13, side * 12, 4.6, "#fffbed");
      } else if (id === "hearts") {
        p(
          "M0 12 C-26 -4 -8 -19 0 -9 C8 -19 26 -4 0 12Z",
          grad(-11, 11, "#ff88bc", "#fb395c", "#c51d62"),
          "#fff2fc",
          1.7,
        );
        p("M-9 -4Q-9 -8 -6 -8", null, "#fff7fd", 2.4);
      } else if (id === "bubbles") {
        oval(
          0,
          0,
          12,
          12,
          grad(-12, 12, "#8efbffdd", "#3184c077", "#9475ffdf", "#ffcded"),
          "#f8ffff",
          1.8,
        );
        p("M-8 -3Q-6 -9 0 -8", null, "#fff", 2.7);
        oval(6, 5, 2, 2, "#a9ffff");
        oval(12, side * 12, 3.7, 3.7, "#41c7ebaa", "#fff", 1.3);
      } else if (id === "leaves") {
        transform(0, 0, side * 0.14, side, 1);
        p(
          "M-7 9 Q-17 -7 11 -13 Q15 11 -7 9Z",
          grad(-14, 10, "#d3f251", "#66c346", "#008260"),
          "#fffee1",
          1.6,
        );
        p("M-11 12Q-2 4 7 -7M-2 3L-3 -4M1 0L6 0", null, "#e6ff9c", 1.8);
        end();
      } else if (id === "notes") {
        const note =
          i % 2
            ? "M-7 4V-10L6 -13V5 A6 5 0 1 1 2 0V-6L-3 -5V8 A6 5 0 1 1 -7 4Z"
            : "M-2 1V-14 Q12 -10 8 -1 Q7 -6 3 -6V6 A7 6 0 1 1 -2 1Z";
        p(note, grad(-11, 11, "#cb82ff", "#813bea", "#4e29b9"), "#fff6ff", 1.7);
      }
      end();
    }
  }
  end();
}
