import { pens, pi, sin, cos } from "./paint";
import type { Save, Point } from "./model";
export function props(c: CanvasRenderingContext2D) {
  const { transform, end, oval, p, grad, glint, box } = pens(c);
  function pet(
    s: Save,
    x: number,
    y: number,
    k: number,
    time: number,
    act: string,
    t: number,
    stride: number,
  ) {
    const species = s.pet;
    const fill = ["#fbac55", "#7c8eaf", "#fff5f2", "#7ccb7b", "#e16837", "#a479f7", "#61bfab"][
        species
      ],
      line = "#452836",
      warm = "#fff2cd";
    const bounce = Math.abs(stride) * 6 + (act === "Trick" ? 60 * sin(t * pi) ** 2 : 0);
    transform(x, y, 0, k * Math.min(1.32, (c.canvas.height * 960) / (540 * c.canvas.width)), k);
    oval(3, 1, 36, 7, "#451f3b45");
    transform(0, -bounce - 23, act === "Trick" ? 2 * pi * t : 0);
    if (species === 4) {
      p("M-21 6 C-83 0 -52 -80 -29 -48 Q-20 -38 -42 -26 Q-25 -32 -21 6", fill, line, 2);
    } else {
      transform(-15, 0, sin(9 * time) * 0.25);
      p("M0 4 Q-38 5 -31 -19Q-24 -8 0 -9", fill, line, 2);
      end();
    }
    oval(0, -2, 24, 23, species === 3 ? "#229573" : fill, line, 2.6);
    oval(2, 4, 14, 15, warm);
    for (const i of [-1, 1]) oval(i * 13, 17 + stride * 5 * i, 9, 6, fill, line, 2);
    if (species === 5)
      for (const i of [-1, 1]) {
        transform(i * 18, -14, 0, i, 1);
        p("M0 5Q16 -27 28 -15L33 4 8 9Z", "#c998ff", line, 2);
        end();
      }
    box(-20, -17, 40, 8, 4, ["#dd4641", "#3285d8", "#f196da", "#23ac73"][s.collar]);
    oval(3, -10, 5, 5, "#ffcf3d", "#995621", 1.7);
    transform(
      3,
      -37 + sin(time * 3) * 1.5,
      act === "Love" ? sin(t * pi) * 0.28 : sin(time * 2) * 0.035,
    );
    for (const i of [-1, 1]) {
      transform(i * 19, -13, i * 0.18, i, 1);
      if (species === 0) oval(7, 5, 11, 20, "#8b5036", line, 2.8);
      if ([1, 4, 5].includes(species)) p("M-15 0L6 -21 12 8Z", fill, line, 2.6);
      if (species === 2) {
        oval(-4, -10, 9, 24, fill, line, 2);
        oval(-4, -12, 5, 17, "#ffb8b2");
      }
      if (species === 6 || species === 5) oval(-8, -9, 7, 11, "#fcca4c", line, 2);
      end();
    }
    box(-27, -24, 54, 45, 21, fill, line, 2.6);
    if (species === 0) oval(-12, -4, 11, 16, "#a65531");
    oval(0, 8, 15, 10, warm);
    for (const i of [-1, 1]) {
      if (act === "Love" || act === "Nap") {
        transform(i * 11, 0);
        p("M-4 0 Q0 5 5 0", null, line, 2.5);
        end();
      } else {
        oval(i * 11, -2, 3.4, 5, line);
        oval(i * 11 + 1, -4, 1, 1.6, "#fff");
      }
      oval(i * 18, 6, 4, 2.5, "#f78971");
    }
    oval(0, 4, 4.5, 3, line);
    p("M-6 9Q0 14 6 9", null, line, 2);
    if (act === "Love") {
      transform(0, -45 - t * 31, 0, sin(pi * t));
      p("M0 10C-46 -20 -8 -35 0 -16C8 -35 46 -20 0 10", "#ff4561", "#fff3de", 3);
      end();
    }
    if (act === "Fetch" && t > 0.5) ball(3, 18, 0.48);
    end();
    end();
    end();
  }
  function ball(x: number, y: number, k = 1, rot = 0) {
    transform(x, y, rot, k);
    oval(0, 0, 25, 25, grad(-25, 25, "#fff", "#cde0f4"), "#253457", 3);
    for (let a = 0; a < 5; a++) {
      transform(0, 0, (a * 2 * pi) / 5);
      p("M0 -10L0 -18 M-10 -22L0 -16 10 -22", null, "#273654", 3);
      oval(0, -21, 7, 4, "#273654");
      end();
    }
    p("M0 -11L11 -3 7 10 -7 10 -11 -3Z", "#273654");
    end();
  }
  function object(id: string, x: number, y: number, k = 1, time = 0) {
    transform(x, y, 0, k);
    oval(0, 0, 45, 9, "#7239314a");
    switch (id) {
      case "Ball":
        ball(0, -24);
        break;
      case "Plant":
        box(-26, -44, 52, 45, 10, "#e87749", "#92423a", 3);
        box(-31, -48, 62, 15, 5, "#ff9d68");
        for (let i = -2; i <= 2; i++) {
          transform(0, -45, i * 0.51);
          oval(0, -25, 12, 32, i % 2 ? "#58b55d" : "#218c63");
          end();
        }
        break;
      case "Lamp":
        box(-8, -105, 16, 101, 6, "#b66d3a");
        box(-32, -12, 64, 12, 6, "#cf8543");
        oval(0, -85, 22, 21, "#ffeaae");
        p("M-38 -86 L-25 -141 H25 L38 -86Z", grad(-140, -86, "#e08047", "#ffd94e"), "#a45936", 3);
        break;
      case "Books":
        for (let i = 0; i < 4; i++) {
          box(
            -35 + (i % 2) * 7,
            -16 * (i + 1),
            72,
            16,
            5,
            ["#548edd", "#00a78b", "#fdb63a", "#aa57d5"][i],
          );
          box(-25 + (i % 2) * 7, -16 * (i + 1) + 3, 61, 9, 3, "#fff2d1");
        }
        break;
      case "Trophy":
        box(-30, -16, 60, 16, 5, "#974432");
        box(-6, -55, 12, 40, 4, "#fac34c");
        oval(0, -63, 39, 16, null, "#ffcc4d", 6);
        p(
          "M-31 -86 H31 Q29 -36 0 -36 Q-29 -36 -31 -86",
          grad(-86, -35, "#ffd539", "#ed8a18"),
          "#a46737",
          3,
        );
        glint(0, -65, 14, "#fffaad");
        break;
      case "Cushion":
        box(-47, -37, 94, 40, 17, "#ad3e65");
        oval(0, -32, 47, 15, "#ff87a6");
        oval(0, -32, 12, 5, "#e95181");
        break;
      case "Castle":
        for (const i of [-1, 1, 0]) {
          const h = i ? 66 : 105,
            xx = i * 49;
          box(xx - 26, -h, 52, h, 3, "#ffcc78", "#b16c3b", 3);
          for (let j = -1; j <= 1; j++) box(xx - 7 + j * 17, -h - 12, 14, 18, 1, "#f9b457");
        }
        box(-14, -35, 28, 36, 9, "#905634");
        p("M0 -111V-165L42 -151L0 -138", "#e8586a", "#9f5944", 3);
        break;
      case "Picnic":
        p("M-83 9L-62 -40H62L83 9Z", "#f56a69", "#fff3ce", 4);
        oval(0, -52, 29, 32, null, "#9d5927", 7);
        box(-43, -59, 86, 45, 9, "#d88637", "#9d5927", 3);
        box(-43, -60, 86, 11, 4, "#f6bf5c");
        oval(20, -64, 14, 13, "#ee4141");
        oval(36, -68, 11, 11, "#ffde35");
        break;
      case "Treasure":
        box(-56, -68, 112, 67, 9, "#9f5032", "#70332c", 4);
        box(-61, -56 - time * 36, 122, 38, 9, "#d97739", "#ffcf54", 6);
        box(-11, -33, 22, 22, 5, "#ffcc39");
        for (let i = 0; i < 9; i++) {
          oval(42 * cos(i * 7), -30 - time * (60 + 44 * sin(i)), 10, 12, "#ffd44a", "#fff398", 3);
        }
        break;
      case "Water":
        for (let j = -2; j <= 2; j++) {
          transform(j * 37, -1, 0, 0.15 + 0.85 * time);
          box(-3, -58, 6, 60, 3, "#328644");
          oval(9, -23, 13, 6, "#4cba53");
          for (let i = 0; i < 5; i++)
            oval(
              13 * cos(i * 1.256),
              -58 + 13 * sin(i * 1.256),
              11,
              11,
              j % 2 ? "#ffd453" : "#ff7190",
            );
          oval(0, -58, 8, 8, "#fff3ce");
          end();
        }
        break;
    }
    end();
  }
  function toy(
    s: Save,
    act: string,
    x: number,
    y: number,
    t: number,
    loop: boolean,
    target?: Point | null,
  ) {
    const u = sin(pi * t),
      side = x > 480 ? -1 : 1;
    const xx = x + side * 198;
    if (act === "Plane") {
      const at = (v: number) => {
        if (!loop) return [x + side * 490 * v, y - 65 - 234 * sin(v * pi * 0.9)];
        if (v < 0.35)
          return [x + (side * 220 * v) / 0.35, y - 65 - (y - 292) * sin((pi * v) / 0.7)];
        if (v < 0.79) {
          const a = (2 * pi * (v - 0.35)) / 0.44;
          return [x + side * (220 + 86 * sin(a)), 141 + 86 * cos(a)];
        }
        return [
          x + side * (220 + (370 * (v - 0.79)) / 0.21),
          227 + 108 * sin(((v - 0.79) * pi) / 0.42),
        ];
      };
      for (let i = 1; i < 32 && t > i * 0.006; i++) {
        const [a, b] = at(t - i * 0.006);
        oval(a, b, 4 - 0.11 * i, 4 - 0.11 * i, "#fff8d5e6");
      }
      const [a, b] = at(t),
        [d, e] = at(t + 0.001);
      transform(a, b, Math.atan2(e - b, d - a), 1.15);
      p("M-35 -14L37 0 -20 13 -16 2Z", ["#fffbee", "#ff9573", "#5de9ff"][s.plane], "#58397f", 2);
      p("M-16 2L37 0 -18 17Z", "#8b73cb");
      p("M-23 12L37 0 -10 3Z", "#d7cfff");
      end();
    }
    if (act === "Bubbles")
      for (let i = 0; i < 19; i++) {
        const v = (t + i * 0.036) % 1;
        const r = 8 + (i % 7) * 3;
        const a = x + side * (54 + v * 288 + sin(i * 7 + v * 11) * v * 150),
          b = y - 85 - v * 371;
        oval(a, b, r, r, "#98edff82", "#fffde4", 2);
        oval(a - r * 0.37, b - r * 0.36, 4, 5, "white");
      }
    if (act === "Kick" || act === "Pass" || act === "Fetch") {
      const dist =
        act === "Kick"
          ? sin(t * pi * 0.68) * 432
          : act === "Pass"
            ? sin(pi * t) ** 2 * 181
            : u * 282;
      if (act !== "Fetch" || t <= 0.5)
        ball(
          x + side * (48 + dist),
          y - 26 - 122 * Math.abs(sin(pi * t * (act === "Fetch" ? 2 : 3))) * (1 - t),
          act === "Fetch" ? 0.55 : 1,
          pi * t * 6,
        );
    }
    if (act === "Kite") {
      const a = target?.x ?? x + side * (205 + 75 * sin(t * 9)),
        b = target?.y ?? y - 120 - 238 * u;
      c.beginPath();
      c.moveTo(x + side * 47, y - 83);
      c.quadraticCurveTo(x + side * 210, y - 101, a, b);
      c.strokeStyle = "#4a3c5a";
      c.lineWidth = 2;
      c.stroke();
      transform(a, b, 0.32 * cos(t * 10));
      p("M0 -55 L-45 0 0 64 45 0Z", "#ffcc3d", "#fff", 4);
      p("M-45 0L0 -55V64L45 0Z", "#ee4f68");
      p("M0 64 Q-38 81 5 100 T-10 144", null, "#8f4aa8", 4);
      end();
    }
    if (act === "Ferris") {
      transform(xx, 206);
      p("M-77 220L0 0 77 220Z", null, "#6f4289", 15);
      oval(0, 0, 131, 131, null, "#f9ba25", 9);
      for (let i = 0; i < 8; i++) {
        const r = (i * pi) / 4 + t * 2 * pi;
        transform(0, 0, r);
        box(-3, 0, 6, 131, 2, "#ffce65");
        transform(0, 130, -r);
        box(-23, -13, 46, 37, 10, i % 2 ? "#009a9f" : "#fc5564", "#fff2c1", 3);
        box(-16, -8, 32, 17, 5, "#d3f9ff");
        end();
        end();
      }
      oval(0, 0, 18, 18, "#ee4d62");
      end();
    }
    if (act === "Scoot") {
      transform(x, y, 0, side, 1);
      for (const i of [-1, 1]) oval(i * 62, 1, 10, 10, "#30345d", "#fd8d43", 4);
      p("M-67 -9H65L49 -99H26", null, "#1b95ad", 9);
      end();
    }
    if (["Castle", "Treasure", "Water", "Picnic"].includes(act))
      object(act, xx, y, 1.35 * (0.45 + 0.55 * Math.min(1, t * 5)), Math.min(1, t * 3));
  }
  return { pet, ball, object, toy };
}
