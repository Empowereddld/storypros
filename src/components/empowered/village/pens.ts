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
