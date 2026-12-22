// All dimensions follow the 880 × 317 brand artwork. Draw from the real image
// throughout so the last frame matches the logo that moves into the welcome.
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const progress = (time: number, start: number, end: number) =>
  Math.max(0, Math.min(1, (time - start) / (end - start)));
const ease = (x: number) => x * x * (3 - 2 * x);
export const smooth = (time: number, start: number, end: number) =>
  ease(progress(time, start, end));
export function glide(time: number, start: number, end: number) {
  const q = progress(time, start, end);
  return q * q * q * (10 + q * (-15 + 6 * q));
}
export function logoWidth(w: number, h: number) {
  return Math.min(w * mix(0.79, 0.55, smooth(w / h, 0.48, 1.45)), (h / 1260) * 880);
}

export function createFlight(c: CanvasRenderingContext2D, logo: HTMLImageElement) {
  const { width: w, height: h } = c.canvas;
  const r = logoWidth(w, h) / 880;
  const PI = Math.PI,
    sin = Math.sin;
  const duration = 2.34;
  // prettier-ignore
  const shape={
    wings:[168,-6,376,-6,376,81,319,149,268,149,261,133,244,145,232,145,232,124,224,113,168,98],
    star:[39,85,118,85,118,165,39,165],
    spark:[326,124,383,124,383,176,326,176],
    streak1:[134,119,229,119,229,149,173,227,150,229,134,218],
    streak2:[176,239,188,208,222,164,253,137,265,137,265,182,210,246,189,255,177,248],
    book:[-4,173,115,173,123,195,134,215,146,227,170,235,178,251,198,256,210,254,260,201,297,176,418,176,418,323,-4,323],
    story:[409,28,886,28,886,175,548,175,548,185,409,185],
    pros:[451,185,548,185,548,175,868,175,868,310,451,310]
  };
  function drawPart(id: keyof typeof shape) {
    const points = shape[id];
    c.save();
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.clip();
    c.drawImage(logo, 0, 0);
    c.restore();
  }
  function placed(
    id: keyof typeof shape,
    x: number,
    y: number,
    X: number,
    Y: number,
    angle: number,
    size: number,
    opacity = 1,
    bank = 1,
    axis = 0,
  ) {
    if (opacity <= 0 || size <= 0.001) return;
    c.save();
    c.globalAlpha *= Math.max(0, Math.min(1, opacity));
    c.translate(X, Y);
    c.rotate(angle + axis);
    c.scale(size, size * bank);
    c.rotate(-axis);
    c.translate(-x, -y);
    drawPart(id);
    c.restore();
  }
  // Parametrise the aerobatic arc by distance, so speed and pitch are independent
  // of the control point spacing. A small speed change at the top gives a glide.
  function trajectory(left: number) {
    const entry = Math.min(-350, left - 120);
    const approach = Math.max(-322, mix(entry, -80, 0.51));
    const knots = [
      [entry, -77],
      [mix(entry, -80, 0.28), -94, approach, 40 + (-80 - approach) / 3, -80, 40],
      [40, 0, 324, -30, 324, -157],
      [324, -253, 241, -307, 142, -301],
      [19, -294, -81, -215, -72, -94],
      [-64, 18, 12, 119, 123, 119],
      [183, 119, 239, 107, 282, 70],
    ];
    const pts = [{ x: entry, y: -60, s: 0, q: 0 }];
    let s = 0,
      q = 0;
    for (let k = 1; k < knots.length; k++) {
      const [ax, ay] = knots[k - 1].slice(-2);
      const [bx, by, cx, cy, dx, dy] = knots[k];
      for (let i = 1; i <= 200; i++) {
        const t = i / 200,
          u = 1 - t;
        const v = (a: number, b: number, c: number, d: number) =>
          a * u * u * u + 3 * b * u * u * t + 3 * c * u * t * t + d * t * t * t;
        const x = v(ax, bx, cx, dx),
          y = v(ay, by, cy, dy);
        const last = pts[pts.length - 1];
        const ds = Math.hypot(x - last.x, y - last.y);
        s += ds;
        q += ds * (1 + 0.32 * smooth(-y, 55, 300));
        pts.push({ x, y, s, q });
      }
    }
    const by = (field: "s" | "q", value: number) => {
      let lo = 0,
        hi = pts.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (pts[mid][field] > value) hi = mid;
        else lo = mid;
      }
      const a = pts[lo],
        b = pts[hi],
        p = progress(value, a[field], b[field]);
      return { x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), s: mix(a.s, b.s, p) };
    };
    const at = (s: number) => by("s", s);
    const turn = (pt: { s: number }) => {
      const before = at(pt.s - 9),
        after = at(pt.s + 9);
      return Math.atan2(after.y - before.y, after.x - before.x);
    };
    const dots: ReturnType<typeof at>[] = [];
    for (let d = s - 120; d > 0; d -= 28) dots.push(at(d));
    return { dots, turn, s, byTime: (x: number) => by("q", x * q) };
  }
  const flight = trajectory(207 - w / (2 * r * 1.1));
  const sky = c.createLinearGradient(0, 0, w * 0.7, h);
  sky.addColorStop(0, "#f2edff");
  sky.addColorStop(0.51, "#f9f7ff");
  sky.addColorStop(1, "#ece5ff");
  const a = Math.min(w, h) * 0.65;
  const glow = c.createRadialGradient(w * 0.475, h * 0.478, 0, w * 0.475, h * 0.478, a);
  glow.addColorStop(0, "rgba(255,255,255,.88)");
  glow.addColorStop(0.42, "rgba(255,255,255,.59)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  function base(t: number) {
    const a = smooth(t, 0, 0.21);
    const open = 1 - (1 - progress(t, 0, 0.49)) ** 3;
    const flex = sin(PI * progress(t, 0.18, 0.54)) ** 2;
    c.save();
    c.globalAlpha = a;
    c.translate(207, 292 + 34 * (1 - glide(t, 0, 0.43)));
    const grow = 0.88 + 0.12 * open + 0.023 * flex;
    c.scale(grow, grow);
    if (t < 0.54) {
      for (const side of [-1, 1]) {
        c.save();
        c.transform(0.24 + 0.76 * open, -side * (0.63 * (1 - open) - 0.055 * flex), 0, 1, 0, 0);
        c.translate(-207, -292);
        c.beginPath();
        c.rect(207 - side * 0.6, -10, side * 218, 355);
        c.clip();
        drawPart("book");
        c.restore();
      }
    } else {
      c.translate(-207, -292);
      drawPart("book");
    }
    c.restore();
  }
  function paper(t: number) {
    const u = progress(t, 0.23, 1.835);
    if (!u) return;
    // Ease out only for the last part of the approach.
    const cut = 0.785;
    let p = u;
    if (u > cut) {
      const z = (u - cut) / (1 - cut);
      p = cut + (1 - cut) * (z - z * z * z + 0.5 * z * z * z * z);
    }
    p /= (1 + cut) / 2;
    const now = flight.byTime(p);
    const gold = 1 - smooth(t, 1.66, 1.97);
    if (gold > 0) {
      c.save();
      c.fillStyle = "#f9b81a";
      for (const dot of flight.dots) {
        const dist = now.s - dot.s;
        if (dist < 48) continue;
        const wt =
          smooth(dist, 48, 105) *
          (1 - 0.25 * smooth(dist, 390, 1470)) *
          (1 - smooth(t, 1.35 + (0.44 * dot.s) / flight.s, 1.78 + (0.22 * dot.s) / flight.s));
        c.globalAlpha = 0.89 * wt * gold;
        c.beginPath();
        c.arc(dot.x, dot.y, (3 + 2.35 * wt) * (0.7 + 0.3 * gold), 0, PI * 2);
        c.fill();
      }
      c.restore();
    }
    const pose = flight.turn(now);
    const final = smooth(u, 0.81, 1);
    const angle = (pose + 0.706) * (1 - final);
    const size =
      u === 1 ? 1 : 0.81 + 0.055 * sin(PI * u) - 0.135 * smooth(-now.y, 45, 300) + 0.19 * final;
    const roll = u === 1 ? 1 : 1 - 0.21 * smooth(-now.y, 45, 295) - 0.075 * sin(PI * u);
    if (u >= 1) drawPart("wings");
    else placed("wings", 282, 70, now.x, now.y, angle, size, 1, roll, -0.706);
  }
  function shine(
    part: "star" | "spark",
    x: number,
    y: number,
    start: number,
    side: number,
    t: number,
  ) {
    const q = progress(t, start, start + 0.485);
    if (!q) return;
    const size = q <= 0.6 ? 1.15 * ease(q / 0.6) : 1 + 0.15 * (1 - ease((q - 0.6) / 0.4));
    placed(part, x, y, x, y, side * 0.55 * (1 - ease(q)), size, smooth(q, 0, 0.44));
  }
  function wording(part: "story" | "pros", x: number, y: number, t: number, start: number) {
    const f = progress(t, start, start + 0.48);
    const v = 1 - (1 - f) ** 3;
    const lift = sin(PI * progress(f, 0.2, 1)) ** 2;
    placed(
      part,
      x,
      y,
      x + 38 * (1 - v),
      y + 35 * (1 - v) - 3 * lift,
      -0.044 * (1 - v),
      0.9 + 0.1 * v + 0.012 * lift,
      smooth(f, 0, 0.65),
    );
  }
  function frame(t: number) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    c.fillStyle = glow;
    c.fillRect(0, 0, w, h);
    c.save();
    c.translate(w * 0.5, h * 0.5);
    c.scale(r, r);
    c.translate(-440, -158.5);
    if (t >= duration) {
      c.drawImage(logo, 0, 0);
    } else {
      const slide = glide(t, 1.363, 2.069);
      c.save();
      c.translate(440 - 233 * slide, 244 + (1 - slide) * 7);
      c.scale(1.1 - 0.1 * slide, 1.1 - 0.1 * slide);
      c.translate(-207, -244);
      base(t);
      const st = glide(t, 1.516, 1.805),
        st2 = glide(t, 1.567, 1.855);
      placed("streak1", 152, 219, 152, 219, 0, st, smooth(st, 0, 0.42));
      placed("streak2", 189, 241, 189, 241, 0, st2, smooth(st2, 0, 0.42));
      paper(t);
      shine("star", 79, 125, 1.705, -1, t);
      shine("spark", 353, 150, 1.849, 1, t);
      c.restore();
      c.save();
      c.translate(218 * (1 - slide), 0);
      wording("story", 645, 115, t, 1.65);
      wording("pros", 654, 241, t, 1.81);
      c.restore();
    }
    c.restore();
  }
  return frame;
}
