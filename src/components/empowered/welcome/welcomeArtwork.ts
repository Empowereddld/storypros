import { createFlight, glide, logoWidth, mix, progress, smooth } from "./logoFlight";

const ARRIVAL = 2.58;
export const FINISH = 4.06;
const riseProgress = (time: number, a: number, b: number) => 1 - (1 - progress(time, a, b)) ** 4;

// Portrait opens a book below the characters. Landscape turns the page in
// from the right. Anchor the DOM text in the same coordinates as the artwork.
export function welcomeArtwork(
  ctx: CanvasRenderingContext2D,
  logo: HTMLImageElement,
  friends: HTMLImageElement,
  wave: HTMLImageElement,
  host: HTMLElement,
) {
  const { width: w, height: h } = ctx.canvas;
  const wide = w / h >= 1.11;
  const r = wide ? Math.min(w / 960, h / 668) : Math.min(w / 372, h / 756);
  const W = w / r,
    H = h / r;
  const unit = (r * host.clientWidth) / w;
  const px = (W - 960) / 2,
    py = (H - 668) / 2;
  const headerW = wide ? 183 : 148;
  const headerX = wide ? px + 724 : W * 0.5;
  const headerY = wide ? py + 151 : 58 + 0.09 * (H - 756);
  const wordY = wide ? py + 223 : H - 293 - (H - 756) * 0.23;
  const fold = wide ? py + 552 : wordY - 28;
  const heroY = wide ? py + 89 : headerY + 57;
  const heroW = wide ? 447 : Math.min(0.91 * W, (fold - heroY) * 1.205);
  const heroX = wide ? px + 25 : (W - heroW) * 0.5;
  host.style.setProperty("--u", unit + "px");
  host.style.setProperty("--column", headerX * unit + "px");
  host.style.setProperty("--top", wordY * unit + "px");
  host.dataset.layout = wide ? "wide" : "tall";

  const drawFlight = createFlight(ctx, logo);
  function path(d: string, ink: string | CanvasGradient) {
    ctx.fillStyle = ink;
    ctx.fill(new Path2D(d));
  }
  function gradient(g: CanvasGradient, stops: [number, string][]) {
    for (const [p, color] of stops) g.addColorStop(p, color);
    return g;
  }
  function aura(x: number, y: number, r: number, rgba: string) {
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, r);
    cloud.addColorStop(0, rgba);
    cloud.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = cloud;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function littleCloud(x: number, y: number, s: number, alpha: number, flip = false) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.scale(flip ? -s : s, s);
    const g = gradient(ctx.createLinearGradient(0, -48, 0, 16), [
      [0, "#fff"],
      [0.75, "#fefdff"],
      [1, "rgba(252,249,255,0.4)"],
    ]);
    path(
      "M -83 10 Q -90 -2 -71 -8 Q -64 -31 -40 -24 C -26 -64 19 -58 30 -27 Q 62 -34 67 -8 Q 93 -5 90 10 Q 80 17 11 15 Q -70 18 -83 10 Z",
      g,
    );
    ctx.restore();
  }
  function sky(t: number) {
    const alpha = smooth(t, ARRIVAL, 3.22);
    ctx.save();
    ctx.globalAlpha = alpha;
    const backdrop = gradient(ctx.createLinearGradient(0, 0, 0, wide ? H : fold + 37), [
      [0, "#ded2ff"],
      [0.42, "#e9e0ff"],
      [0.75, "#d6c6ff"],
      [1, "#c5aff6"],
    ]);
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, W, H);
    const cx = heroX + heroW * 0.48;
    aura(cx, heroY + heroW * 0.38, heroW * 0.79, "rgba(255,255,255,.89)");
    aura(cx, headerY, heroW * 0.61, "rgba(255,252,245,.6)");
    const drift = (1 - glide(t, 2.5, 3.76)) * 48;
    if (wide) {
      littleCloud(px + 464 + drift, py + 159, 1.16, 0.58, true);
      littleCloud(px - 17 - drift, py + 275, 1.38, 0.56);
      littleCloud(px + 45 - drift, py + 34, 0.68, 0.44, true);
      littleCloud(px + 414 + drift, py + 385, 1.21, 0.66);
      littleCloud(px + 40 - drift, py + 405, 1.52, 0.32);
      littleCloud(px + 100 - drift, py + 423, 0.84, 0.46);
    } else {
      littleCloud(-12 - drift, heroY + 110, 0.74, 0.64);
      littleCloud(W + 7 + drift, heroY + 35, 0.79, 0.64, true);
      littleCloud(W - 26 + drift, heroY + 56, 0.44, 0.4);
      littleCloud(-32 - drift, heroY - 45, 0.69, 0.41);
    }
    ctx.restore();
  }
  function star(
    x: number,
    y: number,
    r: number,
    color: string,
    turn: number,
    amt: number,
    kind = 0,
  ) {
    if (amt <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn + 0.24 * (1 - amt));
    const u = r * amt;
    ctx.scale(u, u);
    if (kind === 0)
      path(
        "M -.093 -.9 Q 0 -1.16 .093 -.9 C .212 -.298 .29 -.226 .82 -.097 Q 1.1 0 .82 .097 C .29 .226 .212 .298 .093 .90 Q 0 1.16 -.093 .90 C -.212 .298 -.29 .226 -.82 .097 Q -1.1 0 -.82 -.097 C -.29 -.226 -.212 -.298 -.093 -.9 Z",
        color,
      );
    else if (kind === 1) {
      ctx.scale(1 / 32, 1 / 32);
      ctx.drawImage(logo, 44, 89, 71, 70, -35, -35, 71, 70);
    } else {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
  }
  function accents(t: number) {
    // x, y, size, colour, rotation, delay, shape. Portrait follows the character group.
    // prettier-ignore
    const stars=wide?[
     [43,58,15,0,-.15,.035,1],[78,77,5,2,0,.07,0],[17,107,4,1,0,.125,2],
     [336,51,9,1,.08,.13,0],[401,75,16,0,.13,.06,1],[440,48,5,3,0,.10,2],
     [460,316,14,1,-.13,.14,0],[439,338,5,0,0,.17,0],
     [26,327,13,0,.08,.04,0],[46,349,5,1,0,.13,0]
    ]:[
     [.006,.018,7,0,.07,.08,0],[.052,-.026,3,2,0,.04,2],
     [.071,.725,12,0,.11,.15,1],[-.009,.675,5,1,-.08,.09,0],
     [.836,-.006,12,0,.15,.17,1],[.914,.055,5,1,-.15,.12,0],
     [.989,.675,10,1,.09,.075,0],[.957,.72,5,0,.1,.18,0],
     [.231,-.039,6.5,1,.14,.14,0],[.115,-.02,3,0,.09,.13,2]
    ];
    const colors = ["#ffbb00", "#9462dc", "#fff", "#b197ed"];
    for (const [x, y, s, k, angle, lag, kind] of stars) {
      const q = progress(t, 3.22 + lag, 3.89 + lag);
      const size = q < 0.63 ? 1.12 * smooth(q, 0, 0.63) : 1.12 - 0.12 * smooth(q, 0.63, 1);
      const lowY = fold - (0.81 - y) * heroW - 60;
      star(
        wide ? px + x : heroX + x * heroW,
        wide ? py + y : y > 0.5 ? lowY : heroY + y * heroW,
        s,
        colors[k],
        angle,
        size,
        kind,
      );
    }
  }
  function cloudBank(t: number) {
    const drift = glide(t, ARRIVAL, 3.57);
    const dx = (1 - drift) * 55,
      dy = (1 - drift) * 72;
    ctx.save();
    ctx.globalAlpha = smooth(t, 2.64, 3.28);
    ctx.translate(0, fold + dy);
    const far = gradient(ctx.createLinearGradient(0, -151, 0, 0), [
      [0, "#f9f7ff"],
      [1, "#e7ddff"],
    ]);
    if (wide) {
      ctx.save();
      ctx.translate(px - dx, 0);
      path(
        "M -700 -65 C -480 -138 -210 -56 -90 -137 Q -39 -167 0 -145 Q 55 -164 80 -97 Q 130 -113 165 -61 C 256 -65 288 -17 305 30 L 322 800 L -700 800 Z",
        far,
      );
      ctx.restore();
      ctx.translate(px + dx, 0);
      path(
        "M 270 780 L 278 40 Q 292 -41 340 -54 C 400 -60 376 -133 446 -123 C 490 -181 529 -156 581 -179 Q 684 -217 756 -133 L 2344 -128 L 2344 780 Z",
        far,
      );
    } else {
      ctx.translate(-dx, 0);
      path(
        "M -60 -98 C -31 -117 12 -127 38 -91 Q 75 -95 89 -55 Q 131 -56 152 -3 L 154 80 L -60 80 Z",
        far,
      );
      ctx.translate(W + 2 * dx, 0);
      ctx.scale(-1, 1);
      path(
        "M -58 -72 C -12 -124 35 -129 48 -89 C 83 -95 101 -54 103 -39 Q 126 -46 143 -9 L 143 80 L -58 80 Z",
        far,
      );
    }
    ctx.restore();
  }
  function characters(t: number) {
    if (t <= 2.91) return;
    const rise = riseProgress(t, 2.91, 3.83);
    const light = smooth(t, 2.91, 3.49);
    const width = heroW * mix(0.95, 1, rise);
    const x = heroX + (heroW - width) / 2,
      y = heroY + (1 - rise) * (fold - heroY) * 0.54;
    ctx.save();
    ctx.globalAlpha = light;
    // Stage the two original images relative to the airplane artwork.
    ctx.translate(x, y);
    ctx.scale(width / 860, width / 860);
    ctx.drawImage(wave, 248, 34, wave.width * 0.709, wave.height * 0.709);
    // The left character on the original sprite, with a gutter past his hair.
    ctx.beginPath();
    ctx.moveTo(-1, -1);
    ctx.lineTo(435, -1);
    ctx.lineTo(435, 179);
    ctx.lineTo(416, 217);
    ctx.lineTo(404, 1101);
    ctx.lineTo(-1, 1101);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(friends, 0, 0);
    ctx.restore();
  }
  function paperTint(top: number) {
    return gradient(ctx.createLinearGradient(0, -top, 0, H - top), [
      [0, "#ffffff"],
      [0.77, "#fdfbff"],
      [1, "#f4f0ff"],
    ]);
  }
  function foreground(t: number) {
    const a = smooth(t, 2.63, 3.08),
      p = riseProgress(t, 2.63, 3.51);
    ctx.save();
    ctx.globalAlpha = a;
    if (!wide) {
      ctx.translate(W / 2, fold + (1 - p) * (H - fold + 100));
      ctx.scale(W / 372, 1);
      const back =
        "M -200 -43 Q -174 -56 -134 -53 C -66 -52 -37 -27 0 0 C 51 -44 99 -53 145 -53 Q 180 -54 200 -44 L 201 800 L -201 800 Z";
      const mid =
        "M -200 -32 C -145 -52 -69 -45 0 0 C 53 -37 133 -57 200 -32 L 201 800 L -201 800 Z";
      const paper =
        "M -190 -17 C -130 -45 -51 -22 -5 0 Q 0 3 5 0 C 60 -29 143 -41 190 -17 L 201 800 L -201 800 Z";
      ctx.save();
      ctx.translate(0, -4 * (1 - p));
      path(back, "#e6dafa");
      path(mid, "#f5eeff");
      const g = gradient(ctx.createLinearGradient(0, -16, 0, H - fold), [
        [0, "#ffffff"],
        [0.6, "#fdfbff"],
        [1, "#f5f1ff"],
      ]);
      path(paper, g);
      ctx.restore();
    } else {
      ctx.translate(px + (1 - p) * (W * 0.64 + 200), py);
      // The right page unfurls toward the characters.
      const d1 =
        "M 354 -650 L 359 -50 C 531 59 526 202 490 365 Q 426 579 606 1000 L 1880 1000 L 1880 -650 Z";
      const d2 =
        "M 375 -650 L 380 -50 C 559 93 540 242 502 383 Q 462 621 607 1000 L 1880 1000 L 1880 -650 Z";
      const paper =
        "M 430 -650 L 432 -50 C 586 108 548 239 512 388 Q 463 580 607 1000 L 1880 1000 L 1880 -650 Z";
      path(d1, "#e9e0ff");
      path(d2, "#f6f2ff");
      const g = paperTint(py);
      path(paper, g);
    }
    ctx.restore();
    if (wide) {
      ctx.save();
      const cloudY = fold + (H - fold + 175) * (1 - riseProgress(t, 2.65, 3.55));
      ctx.translate(px, cloudY);
      ctx.globalAlpha = smooth(t, 2.65, 3.14);
      const cloud = gradient(ctx.createLinearGradient(0, -101, 0, 165), [
        [0, "#faf8ff"],
        [1, "#efebfb"],
      ]);
      path(
        "M -1050 -50 Q -240 -113 -64 -109 C 3 -139 69 -95 77 -51 C 120 -79 173 -62 190 -20 C 232 -21 246 -8 259 6 C 278 -14 309 -27 349 -20 Q 373 -82 432 -63 Q 461 -117 521 -92 Q 554 -49 539 110 L 543 850 L -1050 850 Z",
        cloud,
      );
      const top = paperTint(cloudY);
      path(
        "M -1100 -23 Q -320 30 -46 -24 Q 0 -68 59 -29 C 135 -40 151 -6 177 11 C 257 38 386 -19 421 3 C 450 -58 495 -42 524 -43 Q 558 -74 618 -57 Q 700 -128 800 -69 Q 880 -101 953 -53 L 2100 -49 L 2100 840 L -1100 840 Z",
        top,
      );
      ctx.restore();
    }
  }
  return function draw(t: number) {
    if (t <= ARRIVAL) return drawFlight(t);
    if (t < 3.22) drawFlight(0);
    ctx.save();
    ctx.scale(r, r);
    sky(t);
    cloudBank(t);
    characters(t);
    accents(t);
    foreground(t);
    const p = glide(t, ARRIVAL, 3.35);
    const lw = mix(logoWidth(W, H), headerW, p);
    const lx = mix(W * 0.5, headerX, p),
      ly = mix(H * 0.5, headerY, p);
    ctx.drawImage(logo, lx - lw * 0.5, ly - (lw * 0.5 * 317) / 880, lw, (lw * 317) / 880);
    ctx.restore();
  };
}
