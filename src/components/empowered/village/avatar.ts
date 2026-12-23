// The tall Story Village character from story-village-portals (664abe8).
import { pens, sin, cos, pi } from "./pens";

const hip = 71;
const torso = 1.45;
const head = 0.87;
const hair = "#342033";
const light = "#da9059";
const skin = "#4b1e2790";
const shine = "#ffffff28";
const shirt = "#ffba22";
const seam = "#41184775";

export function drawAvatar(
  c: CanvasRenderingContext2D,
  scale: number,
  t: number,
  walk: number,
  face: number,
  back = false,
) {
  const { transform, end, oval, box, p, grad } = pens(c);
  const wave = sin(t * pi);
  const swing = walk * 0.4;
  const bob = 2.5 * Math.abs(walk);

  transform(0, 0, 0, scale);
  const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 45);
  shadow.addColorStop(0, "#3519288c");
  shadow.addColorStop(1, "#45173800");
  transform(0, 1, 0, 1, 0.25);
  oval(0, 0, 45, 45, shadow);
  end();

  // Start at the hips. Keep the feet on the path through each stride.
  transform(0, -hip - bob, face * 0.08, 1 - 0.08 * Math.abs(face), 1);
  for (const i of [-1, 1]) {
    const stride = walk * i;
    const lift = Math.max(0, stride) * 13;
    const bend = Math.max(0, stride) * (0.15 + 0.18 * Math.abs(face));
    const angle = -0.042 * i - 0.45 * bend + face * i * swing * (back ? 1.1 : 0.33);
    transform(11 * i, 0, angle);
    const leg = (hip - 6 + 2.5 * Math.abs(stride) - lift) / 26;
    box(-7, -5, 14, 11 * leg + 10, 6, "#332d59");
    transform(0, 11 * leg, bend);
    box(-6, -3, 12, 15 * leg + 2, 4, "#44416d");
    transform(0, 15 * (leg - 1));
    box(-6, 8, 12, 6, 2, "#fff2cf");
    transform(0, 15, -angle - bend + stride * 0.09, i * (1 + 0.08 * stride), 1 + 0.08 * stride);
    box(-8, -4, 23, 12, 6, "#863d40");
    box(-8, -6, 23, 11, 5, "#ef453b");
    box(-9, 2, 25, 5, 2, "#fff8dd");
    box(-7, -5, 18, 2, 1, "#fff6de59");
    for (const u of [-1, 3]) {
      transform(u, -2, -0.18);
      box(0, -2, 2, 4, 1, "#fff6de");
      end();
    }
    p("M7 -3 Q14 -3 14 2 H6Z", "#fffbdf9e");
    end();
    end();
    end();
    end();
  }

  for (const i of [-1, 1]) {
    const h = i === 1 ? wave * (1.4 + 0.22 * sin(t * 8 * pi)) : 0;
    transform(20 * i, -24 * torso, -i * (0.28 + h) + swing * (back ? 0.86 : 0.48));
    box(-5, -1, 10, 16 * torso, 4, light);
    box(-7, -3, 14, 22, 6, seam);
    box(-6, -5, 12, 21, 5, shirt);
    transform(0, 14 * torso, -i * (0.13 + h * 0.66));
    box(-5, -4, 11, 14 * torso + 4, 5, light);
    transform(0, 13 * (torso - 1));
    box(-5, -4, 10, 17, 5, grad(-5, 13, "#4514314a", "#ffffff0d"));
    oval(0, 13, 7, 8, light, skin, 1.1);
    oval(-1, 14, 5, 5, grad(9, 19, "#ffe5ca3b", "#5c20262e"));
    oval(-i * 5, 10, 3, 4, light);
    end();
    end();
    end();
  }
  transform(0, 0, 0, 1, torso);
  const tee = "M-13 -31 Q0 -37 13 -31 Q24 -29 20 -13 L21 2 Q2 7 -21 2 L-20 -13 Q-24 -30 -13 -31Z";
  p(tee, shirt, seam, 2.4);
  const satin = c.createLinearGradient(-21, 0, 21, 0);
  ["#45163955", "#ffffff2a", "#ffffff07", "#40102730", "#4b11275c"].forEach((v, i) =>
    satin.addColorStop(i / 4, v),
  );
  p(tee, satin);
  p("M-19 -1 Q0 3 19 -1", null, seam, 3);
  if (!back) p("M-12 -30 Q0 -20 12 -30", null, "#fff9dfc9", 3);
  if (!back)
    p(
      "M0 -23 L3 -17 L10 -16 L5 -11 L6 -5 L0 -8 L-6 -5 L-5 -11 L-10 -16 L-3 -17Z",
      "#fff7ca",
      "#c7731f96",
      0.9,
    );
  end();
  box(-8, -39 * torso, 16, 12 * torso, 7, light);
  transform(2 * face, -35 * torso - 29 * head, wave * 0.11, head);
  if (back) drawBack(c);
  else drawHead(c, face);
  end();
  end();
  end();
}

function drawHead(c: CanvasRenderingContext2D, face: number) {
  const { transform, end, oval, box, p, grad } = pens(c);
  for (const i of [-1, 1]) {
    transform(i * 34, -33, 0, 1.03);
    oval(0, 0, 19, 19, hair);
    for (let a = 0; a < 7; a++) oval(13 * cos(a * 0.898), 13 * sin(a * 0.898), 8, 8, hair);
    oval(-6, -11, 8, 4, shine);
    oval(6, -12, 4, 3, shine);
    p("M-9 14 L7 2", null, "#ffc032", 5);
    end();
  }
  oval(0, -10, 37, 33, hair);
  for (const i of [-1, 1]) {
    oval(i * 34, 5, 8, 10, skin);
    oval(i * 35, 5, 5, 6, light);
  }
  box(-33, -29, 66, 61, 27, light, skin, 2);
  box(-31, -28, 62, 56, 24, light);
  const shade = c.createRadialGradient(-8, -5, 12, 0, 2, 34);
  shade.addColorStop(0, "#ffdda037");
  shade.addColorStop(0.78, "#ffe5b100");
  shade.addColorStop(1, "#782b2752");
  box(-32, -28, 64, 59, 26, shade);
  transform(6 * face, 0);
  for (const i of [-1, 1]) {
    transform(13 * i, 3.7, 0, i, 1);
    {
      const upper = "M-8 0 C-8 -10 8 -10 8 0";
      const path = new Path2D(upper + " C8 10 -8 10 -8 0Z");
      c.fillStyle = "#fffef8";
      c.fill(path);
      c.save();
      c.clip(path);
      const x = face * i * 1.5 - 0.4;
      oval(x, 0, 5.55, 6.7, grad(-4, 6, "#271626", "#5b3220"), "#2b1724", 0.65);
      oval(x, -0.4, 3.25, 4.3, "#21162a");
      oval(x - 1.8 * i, -1.9, 1.8, 1.9, "#fff");
      oval(x + 2 * i, 2, 0.86, 0.86, "#ffefca");
      c.restore();
      p(upper, null, "#321d26", 1.65);
    }
    end();
    transform(i * 14, -9, -0.09 * i);
    p("M-5 0 Q-1 -3 5 0", null, hair, 2.8);
    end();
  }
  p("M-2 10 Q0 12 2 10", null, skin, 1.4);
  p("M-8 14 Q0 18 8 14 Q7 23 0 23 Q-7 23 -8 14Z", "#6f2937");
  p("M-5 15.5 Q0 17.5 5 15.5", null, "#fff2d3", 2.6);
  oval(0, 21, 3.8, 1.7, "#ff8490");
  end();
  for (let i = 0; i < 6; i++) {
    const x = -30 + i * 12,
      y = -20 - 8 * sin(i * 0.628);
    oval(x, y, 10.7, 11.6, hair);
    oval(x - 2, y - 4, 4, 2.5, shine);
  }
}

function drawBack(c: CanvasRenderingContext2D) {
  const { transform, end, p, box, oval } = pens(c);
  for (const i of [-1, 1]) {
    oval(34 * i, 4, 6, 8, light, skin, 1.7);
    transform(33 * i, -32, 0, 1.03);
    oval(0, 0, 19, 19, hair);
    for (let j = 0; j < 7; j++) oval(13 * cos(j * 0.898), 13 * sin(j * 0.898), 8, 8, hair);
    oval(-7, -11, 7, 4, shine);
    oval(5, -12, 4.5, 3, shine);
    p("M-9 14 L7 2", null, "#ffc032", 5);
    end();
  }
  oval(0, -8, 37, 36, hair);
  box(-35, -25, 70, 52, 23, hair);
  for (let i = 0; i < 6; i++) oval(-25 + i * 10, 16 + 8 * sin(i * 0.628), 7, 6, hair);
  p("M-25 -22 Q-15 -36 5 -34", null, shine, 5);
  oval(14, -32, 3.6, 2.8, shine);
  p("M-28 -1 Q-28 14 -15 17", null, "#ffffff11", 3);
}
