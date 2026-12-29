import { starterShirt, type StarterShirt } from "../village/character/shirts";
import { FINAL_ITEM, byId, hairColours, skins, type Avatar } from "@/services/outfit";
import { pens, pi, sin, cos } from "../village/pens";
import { eyes, hairBack, hairTop, storyWings } from "./customArt";
import { headphones, gesture } from "./gestures";
import { clouds, fringe } from "./expressions";
import {
  bands,
  longSleeves,
  jet,
  goggles,
  wreath,
  isFlight,
  isDress,
  dress,
  details,
  drawShoe,
  hood,
  hasHood,
} from "./wardrobeArt";
export { pens, pi, sin, cos };
function topColour(id: string, starter?: StarterShirt) {
  return (id === "sun" ? starterShirt(starter)?.[2] : undefined) ?? byId[id].color;
}
export function person(
  c: CanvasRenderingContext2D,
  save: Avatar,
  px: number,
  py: number,
  k: number,
  pose: string,
  t: number,
  clock: number,
  walk = 0,
  face = 0,
  back = false,
) {
  const { transform, end, oval, box, p, grad, glint } = pens(c);
  const { Tops: top, Shoes: shoe, Hats: hat, Extras: extra } = save.equipped;
  if (!pose && !walk) clock = 0;
  const coat = top === "plum" || isFlight(top),
    hair = save.look?.hair ?? hairColours[save.hair],
    light = save.look?.skin ?? skins[save.skin],
    skin = "#4b1e2790",
    shine = "#ffffff28",
    shirt = topColour(top, save.look?.outfit),
    seam = top === "white" ? "#83778d60" : "#41184775";
  const story = save.build === 2,
    tall = save.build === 1;
  const hip = save.chair ? 32 : tall ? 71 : story ? 60 : 32;
  const torso = tall ? 1.45 : story ? 1.32 : 1;
  const head = tall ? 0.87 : story ? 0.68 : 1;
  const pivot = hip + torso * 31;
  const pulse = sin(t * pi),
    cycle = sin(t * 2 * pi) ** 2;
  const wave = ["Wave", "High five", "Follow me"].includes(pose) ? pulse : 0,
    jack = pose === "Jumping jacks" ? cycle : 0,
    frog = pose === "Frog hops" ? cycle : 0;
  const groove = sin(t * 2 * pi) * pulse;
  const sway = pose === "Sway" ? groove : 0,
    disco = pose === "Disco" ? groove : 0;
  const shuffle = pose === "Shuffle" ? sin(t * 4 * pi) * pulse : 0;
  const robot = pose === "Robot" ? Math.tanh(6 * sin(t * 2 * pi)) * pulse : 0;
  const hula = pose === "Hula" ? groove : 0;
  const flex = pose === "Flex" ? Math.min(1, pulse * 1.45) ** 2 : 0;
  const hop = pose === "Hop" ? Math.max(0, sin(((t - 0.16) * pi) / 0.68)) : 0;
  const front = ["Heart", "Peek", "Clap", "Hula"].includes(pose);
  const dance = ["Dance", "Laugh", "Cheer"].includes(pose)
    ? sin(4 * pi * t) * pulse * 0.68
    : sway * 0.42 + disco * 0.22 + shuffle * 0.25;
  const jump = pose === "Jump" ? 4 * t * (1 - t) : frog * 0.68 + jack * 0.23;
  if (shuffle) walk = shuffle;
  const throwing = ["Plane", "Throw", "Fetch", "Pass", "Bubbles", "Kite", "Water", "Kick"].includes(
    pose,
  )
    ? sin(Math.min(1, t * 3) * pi)
    : 0;
  const cheer = pose === "Cheer" ? pulse : 0;
  const sit = pose === "Sit" || pose === "Read" ? pulse : 0,
    stretch = pose === "Stretch" ? pulse : 0;
  const blink = clock > 0 && clock % 4.8 > 4.66;
  if (["March", "Run", "Skip", "Moonwalk"].includes(pose))
    walk = sin(t * pi * (pose === "Run" ? 14 : 8)) * pulse;
  const swing = save.chair ? 0 : walk * (hip > 32 ? 0.4 : 0.56);
  const bob =
    (save.chair ? 0 : 2.5 * Math.abs(walk)) +
    7 * Math.abs(dance) +
    jump * 50 +
    (save.chair ? 0 : hop * 20) +
    3 * Math.abs(hula) +
    -sit * 12 +
    (pose === "Skip" ? Math.abs(walk) * 17 : 0) +
    1.2 * sin(clock * 3);
  transform(px, py, 0, k, k);
  const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 45);
  shadow.addColorStop(0, "#3519288c");
  shadow.addColorStop(1, "#45173800");
  transform(0, 1, 0, 1, 0.25);
  oval(0, 0, 45, 45, shadow);
  end();
  transform(sway * 9 + shuffle * 10 - hula * 11, -bob - pivot, 0, 1 - 0.08 * Math.abs(face), 1);
  transform(0, pivot);
  transform(0, 32 - hip);
  if (extra === "rocket") {
    transform(0, -65, 0, 1.24);
    jet(c);
    end();
  }
  if (extra === FINAL_ITEM) {
    transform(0, 0, 0, save.chair ? 0.81 : 1);
    storyWings(c, pulse * (pose === "Wave" || dance || robot || shuffle ? 1 : 0));
    end();
  }
  if (extra === "wings") {
    for (const i of [-1, 1]) {
      transform(0, -32 - 21 * torso, 0, i, torso);
      p(
        "M14 -4 C38 -61 99 -44 53 -1 C86 26 30 47 14 -4Z",
        grad(-35, 37, "#ffe9f4", "#b89aff", "#84e4fc"),
        "#fff7f8",
        3,
      );
      glint(45, -14, 9, "#fffbec");
      end();
    }
  }
  if (extra === "bag") box(-31, -32 - 38 * torso, 62, 49 * torso, 13, "#1fbda9", "#226265", 3);
  if (top === "star") {
    transform(0, -32, 0.05 * sin(clock * 3), 1, torso);
    transform(0, 32);
    p("M-23 -58 Q-22 -20 -46 -7 Q-4 5 40 -6 Q15 -43 24 -58", "#c5324b", "#ffb437", 3);
    end();
    end();
  }
  if (save.chair) {
    box(-34, -49, 68, 35, 8, "#304877");
    box(-40, -34, 78, 9, 4, "#161f46");
  }
  transform(
    0,
    -32,
    hula * 0.14 +
      sway * 0.18 +
      disco * 0.12 +
      robot * 0.08 +
      dance * 0.13 +
      face * 0.08 +
      stretch * 0.24 +
      (pose === "Think" ? -0.16 * pulse : 0),
  );
  for (const i of [-1, 1]) {
    const kick = pose === "Kick" && i === 1 ? sin(Math.min(1, t * 3) * pi) : 0;
    // Lift one shoe while the other is planted. A front-facing walk foreshortens the
    // raised shin. Only the side view needs significant sideways travel.
    const stride = save.chair ? 0 : walk * i;
    const lift = Math.max(0, stride) * (hip > 32 ? 13 : 7);
    const bend = Math.max(0, stride) * (0.15 + 0.18 * Math.abs(face));
    const angle = -0.042 * i - 0.45 * bend + face * i * swing * (back ? 1.1 : 0.33);
    transform(
      11 * i,
      0,
      angle - dance * 0.45 - i * (hop * 0.32 + jump * 0.61 + jack * 0.57 + sit * 0.94 + kick * 1.3),
    );
    const leg = (hip - 6 + 2.5 * Math.abs(stride) - lift) / 26;
    box(-7, -5, 14, 11 * leg + 10, 6, top === "race" ? "#ba2e2b" : story ? "#263559" : "#332d59");
    if (story) box(-6, -1, 2.3, 10 * leg, 1, "#667baa66");
    transform(0, 11 * leg, bend + 0.2 * jump + (save.chair ? 0 : 0.25 * hop));
    box(-6, -3, 12, 15 * leg + 2, 4, top === "race" ? "#e33538" : story ? "#354870" : "#44416d");
    transform(0, 15 * (leg - 1));
    box(-6, 8, 12, 6, 2, "#fff2cf");
    transform(0, 15, -angle - bend + stride * 0.09, i * (1 + 0.08 * stride), 1 + 0.08 * stride);
    box(-8, -4, 23, 12, 6, shoe === "black" ? "#18161e" : "#863d40");
    box(-8, shoe === "boots" ? -11 : -6, 23, shoe === "boots" ? 17 : 11, 5, byId[shoe].color);
    box(-9, 2, 25, 5, 2, "#fff8dd");
    box(-7, -5, 18, 2, 1, "#fff6de59");
    for (const u of [-1, 3]) {
      transform(u, -2, -0.18);
      box(0, -2, 2, 4, 1, "#fff6de");
      end();
    }
    p("M7 -3 Q14 -3 14 2 H6Z", "#fffbdf9e");
    drawShoe(c, shoe);
    if (shoe === "skate") {
      for (const xx of [-3, 10]) oval(xx, 6, 4, 4, "#343967", "#ffe168", 1.4);
    }
    end();
    end();
    end();
    end();
  }
  if (save.chair)
    for (const i of [-1, 1]) {
      transform(i * 28, 11, 0, 0.55, 1);
      oval(0, 0, 23, 23, "#7585e7", "#1c2047", 4);
      oval(0, 0, 16, 16, "#c0e6ff", "#fff", 2);
      transform(0, 0, clock * walk);
      p("M0 -16V16 M-16 0H16", null, "#35418c", 3);
      end();
      end();
    }
  for (const i of [-1, 1]) {
    if (front || pose === "Think") continue;
    const h = i === 1 ? wave * (1.4 + 0.22 * sin(t * 8 * pi)) + throwing : 0;
    const lift =
      flex * 1.13 +
      hop * 1.77 +
      jack * 1.85 +
      stretch * 2 +
      Math.max(0, disco * i) * 2.45 +
      Math.abs(sway) * 0.86 +
      Math.max(0, robot * i) * 1.25 +
      Math.abs(shuffle) * 0.5 +
      cheer * 1.45 +
      (pose === "Shrug" ? 0.84 * pulse : 0);
    transform(
      20 * i,
      -24 * torso,
      -i * (0.28 + jump * 1.1 + h + lift + Math.abs(dance) * 0.95) +
        swing * (back ? 0.86 : 0.48) +
        dance * 0.45,
    );
    box(-5, -1, 10, 16 * torso, 4, light);
    box(-7, -3, 14, 22, 6, seam);
    box(-6, -5, 12, 21, 5, coat ? (top === "nova" ? "#ffe0ef" : "#fff0d2") : shirt);
    bands(c, top, i);
    transform(
      0,
      14 * torso,
      -i *
        (flex * 1.68 +
          hop * 0.3 +
          robot * i * 1.45 +
          Math.abs(shuffle) * 0.86 +
          0.13 +
          h * 0.66 +
          jump * 0.31 +
          Math.abs(dance) * 0.38),
    );
    box(-5, -4, 11, 14 * torso + 4, 5, coat || longSleeves(top) ? shirt : light);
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
  shirtFront(c, top, extra, back, save.look?.outfit);
  if (extra === FINAL_ITEM) {
    p("M-18 -26 Q0 -10 18 -26", null, "#b76720", 3);
    p("M-18 -27 Q0 -11 18 -27", null, "#ffe47b", 2);
    p(
      "M0 -18 Q-6 -22 -12 -20 V-9 Q-5 -10 0 -7 Q5 -10 12 -9 V-20 Q6 -22 0 -18Z",
      "#31217c",
      "#ffcd62",
      1.8,
    );
    glint(0, -14, 5, "#8affff");
  }
  if (extra === "scarf") {
    box(-21, -34, 42, 12, 5, "#d6364d");
    box(8, -30, 10, 24, 3, "#f55a4b");
  }
  end();
  if (story || tall) {
    box(-8, -39 * torso, 16, 12 * torso, 7, light);
  }
  transform(
    2 * face,
    story || tall ? -35 * torso - 29 * head : -57,
    hula * 0.16 + dance * 0.13 + wave * 0.11 + (story ? 0.027 * sin(clock * 2) : 0),
    head,
    story ? head * 1.08 : head,
  );
  // Never paint the hair under the jaw, even for the widest or longest styles.
  c.save();
  c.beginPath();
  c.rect(-105, -90, 210, 180);
  c.rect(-18, 24, 36, 66);
  c.clip("evenodd");
  hairBack(c, save.style, hair);
  if (save.style === 6) clouds(c, hair, clock);

  if (save.style === 0) {
    for (const i of [-1, 1]) {
      transform(i * 34, -33, 0, 1.03);
      oval(0, 0, 19, 19, hair);
      for (let a = 0; a < 7; a++) oval(13 * cos(a * 0.898), 13 * sin(a * 0.898), 8, 8, hair);
      oval(-6, -11, 8, 4, shine);
      oval(6, -12, 4, 3, shine);
      p("M-9 14 L7 2", null, "#ffc032", 5);
      end();
    }
  }
  if (save.style === 3) box(-43, -29, 86, 71, 25, hair);
  if (save.style === 5)
    for (const i of [-1, 1])
      for (let a = 0; a < 6; a++) {
        oval(i * (32 + 3 * sin(a * 0.63)), 4 + a * 7, 8, 8, hair);
        if (a === 5) oval(i * 34, 36, 6, 5, "#ec6faa");
      }
  if (save.style !== 4) oval(0, -10, 37, save.style === 12 ? 27 : 33, hair);
  c.restore();

  for (const i of [-1, 1]) {
    if (save.look?.aids) oval(i * 38, 3, 6, 10, "#854fda");
    oval(i * 34, 5, 8, 10, skin);
    oval(i * 35, 5, 5, 6, light);
  }
  if (back && save.style === 4) {
    box(-33, -29, 66, 61, 27, light, skin, 2);
  } else if (back) {
    // Face the doorway during the short walk into a building or a book.
    oval(0, -8, 37, 36, hair);
    box(-35, -25, 70, 52, 23, hair);
    for (let i = 0; i < 6; i++) oval(-25 + i * 10, 16 + 8 * sin(i * 0.628), 7, 6, hair);
    p("M-25 -22 Q-15 -36 5 -34", null, shine, 5);
    oval(14, -32, 3.6, 2.8, shine);
  } else {
    box(-33, -29, 66, 61, 27, light, skin, 2);
    box(-31, -28, 62, 56, 24, light);
    const shade = c.createRadialGradient(-8, -5, 12, 0, 2, 34);
    shade.addColorStop(0, "#ffdda037");
    shade.addColorStop(0.78, "#ffe5b100");
    shade.addColorStop(1, "#782b2752");
    box(-32, -28, 64, 59, 26, shade);
    if (story) {
      p(
        "M-31 -2 Q-31 -32 0 -32 Q32 -32 32 -2 Q20 -20 0 -17 Q-25 -20 -31 -2",
        grad(-25, -3, "#501a2770", "#501a2700"),
      );
      oval(-9, -1, 20, 18, grad(-21, 15, "#fff2ba15", "#ffe29300"));
    }
    transform(6 * face, 0);
    for (const i of [-1, 1]) {
      if (blink || ((pose === "Dance" || pose === "Laugh") && pulse > 0.35)) {
        transform(i * 13, 4);
        p("M-5 1 Q0 -5 5 1", null, "#352139", 3);
        end();
      } else eyes(c, i, save.eyes, save.iris, face);
      transform(i * 14, -9, -0.09 * i);
      p("M-5 0 Q-1 -3 5 0", null, hair, 2.8);
      end();
    }
    p("M-2 10 Q0 12 2 10", null, skin, 1.4);
    if (save.glasses) {
      for (const i of [-1, 1]) oval(i * 14, 3.6, 11.65, 11.65, "#ffffff12", "#261c39", 2.35);
      p("M-2.5 2 Q0 0 2.5 2 M-26 1L-33 -1 M26 1L33 -1", null, "#261c39", 2.35);
    }
    if (pose === "Surprise" && pulse > 0.4) oval(0, 19, 5, 6, "#622138");
    else {
      p("M-8 14 Q0 18 8 14 Q7 23 0 23 Q-7 23 -8 14Z", "#6f2937");
      p("M-5 15.5 Q0 17.5 5 15.5", null, "#fff2d3", 2.6);
      oval(0, 21, 3.8, 1.7, "#ff8490");
    }
    end();
    if (save.style >= 8) hairTop(c, save.style, hair);
    else if (save.style === 7) fringe(c, hair);
    else if (save.style === 0 || save.style === 1 || save.style === 6) {
      for (let i = 0; i < 6; i++) {
        const X = -30 + i * 12,
          Y = -20 - 8 * sin(i * 0.628) - (save.style === 6 ? 4 : 0);
        oval(X, Y, 10.7, 11.6, hair);
        oval(X - 2, Y - 4, 4, 2.5, shine);
      }
    } else if (save.style !== 4) {
      p("M-34 0 Q-46 -43 0 -45 Q40 -41 34 -4 Q22 -12 15 -23 Q-1 -10 -34 0Z", hair);
      p("M-25 -16 Q-22 -29 0 -34", null, shine, 5);
    }
    if (save.style === 6) {
      for (let j = 0; j < 18; j++) {
        const x = -32 + j * 3.8,
          y = -15 - 11 * sin(j * 0.185) + 2 * sin(10 * j);
        oval(x, y, 5, 5, hair);
        c.beginPath();
        c.arc(x, y - 2, 2.5, -1.9, 2.4);
        c.strokeStyle = "#ffb98130";
        c.lineWidth = 1.25;
        c.stroke();
      }
    }
  }
  const hue = byId[hat].color;
  if (hat === "cap" || hat === "beanie") {
    box(-39, -51, 78, 35, 19, hue, "#48225399", 2);
    box(-41, -26, hat === "cap" ? 94 : 82, 12, 6, hat === "cap" ? "#2843ae" : "#ffb644");
    oval(0, -52, hat === "cap" ? 6 : 11, hat === "cap" ? 4 : 11, "#ffda62");
    glint(0, -36, 8, "#fff8de");
  }
  if (hat === "crown")
    p(
      "M-30 -23 L-38 -54 -15 -40 0 -62 15 -40 38 -54 30 -23Z",
      grad(-60, -24, "#ffe777", "#efa716"),
      "#fff3ae",
      3,
    );
  if (hat === "cat")
    for (const i of [-1, 1]) {
      transform(i * 25, -35, 0, i, 1);
      p("M-15 1 L10 -24 17 11Z", "#c26691", "#5f306e", 5);
      end();
    }
  if (hat === "chef") {
    box(-32, -56, 64, 32, 8, hue);
    for (const i of [-1, 0, 1]) oval(i * 23, -53 - 7 * (1 - Math.abs(i)), 21, 17, hue);
  }
  if (extra === "phones") headphones(c);
  if (extra === "goggles") goggles(c);
  if (hat === "blooms") wreath(c);
  if (extra === "bow") {
    for (const i of [-1, 1]) oval(27 + 10 * i, -25, 11, 13, "#ff619e", "#ce3566", 2);
    oval(27, -25, 7, 7, "#ffb881");
  }
  end();
  if (pose === "Read" && pulse > 0.2)
    p("M-26 -20L0 -13 26 -20V5L0 11 -26 5Z", "#52baa8", "#fffad3", 3);
  if (front) gesture(c, pose, t, torso, head, light, shirt, coat);
  if (pose === "Think") {
    for (const i of [-1, 1]) {
      const xx = i * 21;
      const yy = -10 - pulse * 13;
      c.beginPath();
      c.moveTo(i * 21, -15);
      c.lineTo(xx, yy);
      c.lineWidth = 11;
      c.strokeStyle = light;
      c.stroke();
      oval(xx, yy, 8, 8, light, skin, 1);
    }
  }
  end();
  end();
  end();
  end();
  end();
}

// Reuse the outfit details on a standalone garment in the catalogue.
export function shirtFront(
  c: CanvasRenderingContext2D,
  top: string,
  extra: string,
  back: boolean,
  starter?: StarterShirt,
) {
  const { p, oval, box, glint } = pens(c);
  if (isDress(top)) {
    dress(c, top);
    return;
  }
  const shirt = topColour(top, starter);
  const seam = top === "white" ? "#83778d60" : "#41184775";
  const coat = top === "plum";
  const satin = c.createLinearGradient(-21, 0, 21, 0);
  (top === "white"
    ? ["#a59cb233", "#ffffff2a", "#ffffff07", "#766d7e09", "#90879933"]
    : ["#45163955", "#ffffff2a", "#ffffff07", "#40102730", "#4b11275c"]
  ).forEach((v, i) => satin.addColorStop(i / 4, v));
  p(
    "M-13 -31 Q0 -37 13 -31 Q24 -29 20 -13 L21 2 Q2 7 -21 2 L-20 -13 Q-24 -30 -13 -31Z",
    shirt,
    seam,
    2.4,
  );
  p("M-13 -31 Q0 -37 13 -31 Q24 -29 20 -13 L21 2 Q2 7 -21 2 L-20 -13 Q-24 -30 -13 -31Z", satin);
  if (top !== "white") p("M-19 -1 Q0 3 19 -1", null, coat ? "#f8dea9" : seam, 3);
  if (back && extra === "bag") {
    box(-15, -29, 30, 30, 7, "#1fbda9", "#226265", 2);
    box(-11, -13, 22, 10, 3, "#73dbc6", "#226265", 1.5);
  } else if (coat && !back) {
    p("M-6 -31 L0 -20 6 -31 M0 -20 V1", null, "#f7e5b6", 2);
    glint(11, -16, 6, "#ffdb62");
    p("M-16 -12 L-10 -9", null, "#fffcda", 2);
  } else if (!back) {
    p(
      "M-12 -30 Q0 -20 12 -30",
      null,
      top === "white" ? "#e8e6ee" : "#fff9dfc9",
      top === "white" ? 1.5 : 3,
    );
    if (top === "sun" && starter === "berry") {
      p("M0 -5 Q-16 -15 -9 -21 Q-4 -25 0 -19 Q4 -25 9 -21 Q16 -15 0 -5Z", "#fff2df");
    } else if (top === "sun" && starter === "ocean") {
      for (const y of [-19, -12, -5]) box(-18, y, 36, 3, 1, "#a1f1ce");
    } else if (top === "sun" || top === "star") {
      p(
        "M0 -23 L3 -17 L10 -16 L5 -11 L6 -5 L0 -8 L-6 -5 L-5 -11 L-10 -16 L-3 -17Z",
        "#fff7ca",
        "#c7731f96",
        0.9,
      );
    }
  }
  if (top === "teal") {
    for (const i of [0, 1, 2]) box(-18, -19 + i * 7, 36, 3, 1, "#ffffffba");
  }
  details(c, top);
  if (top === "leaf") {
    box(-15, -18, 12, 11, 2, "#4a782c");
    box(-16, -19, 14, 4, 2, "#b6dd85");
    oval(-9, -16, 1.5, 1.5, "#ffe594");
  }
  if (top === "space") {
    box(-15, -16, 30, 12, 3, "#83bbda");
    box(-12, -13, 12, 3, 1, "#325c92");
    oval(8, -10, 3, 3, "#ff6d43");
  }

  if (top === "coral") {
    p("M-14 -23 L-10 -9 M14 -23 L10 -9", null, "#fff8ee", 2);
    box(-13, -9, 26, 9, 4, "#ae3053");
  }
  if (extra === "bag") {
    for (const i of [-1, 1]) {
      const xx = 15 * i;
      p("M" + xx + " -28q" + 2 * i + " 8 0 23", null, "#095e59", 5.2);
      p("M" + xx + " -28q" + 2 * i + " 8 0 23", null, "#41dbac", 3.5);
      box(xx - 2, -15, 4.5, 4, 1, "#ffe676");
    }
  }
}

export function showTop(c: CanvasRenderingContext2D, id: string, starter?: StarterShirt) {
  const { transform, end, p, grad } = pens(c);
  const { width, height } = c.canvas;
  const s = Math.min(width / 86, height / 63);
  const color = topColour(id, starter);
  const long = ["plum", "coral", "space"].includes(id) || longSleeves(id);
  const seam = "#3f235756";
  if (isDress(id)) {
    transform(width / 2, height / 2 + 7 * s, 0, s * 1.05);
    dress(c, id);
    end();
    return;
  }
  transform(width / 2, height / 2 + s * (hasHood(id) ? 24 : 19), 0, s);
  if (hasHood(id)) hood(c, id);
  if (id === "star") p("M-21 -35 L-32 9 Q0 16 32 9 L21 -35Z", "#de4d5b", "#eca131", 2);
  if (id === "coral") p("M-18 -32 Q-22 -51 -4 -48 Q20 -50 18 -32Z", "#b62d53", seam, 1.8);
  for (const side of [-1, 1]) {
    transform(0, 0, 0, side, 1);
    const sleeve = long
      ? "M13 -40 Q23 -40 27 -29 L35 -3 Q36 1 31 2 L23 4 L13 -21Z"
      : "M13 -40 Q23 -40 27 -33 L36 -19 L22 -11 L13 -20Z";
    p(
      sleeve,
      id === "plum" || isFlight(id) ? (id === "nova" ? "#ffe0ef" : "#fff0c5") : color,
      seam,
      1.6,
    );
    p(sleeve, grad(-41, 0, "#ffffff45", "#00000000", "#32113b25"));
    if (long || id === "jersey") {
      if (id !== "dino") {
        c.save();
        c.clip(new Path2D(sleeve));
        transform(21, -35, -0.34, 1.22, 0.99);
        bands(c, id, 1);
        end();
        c.restore();
      } else {
        transform(20, -35, -0.34, 0.98, 0.99);
        bands(c, id, 1);
        end();
      }
    }
    if (long) p("M24 2 L33 -1", null, id === "plum" || isFlight(id) ? color : "#63234b60", 3.5);
    else p("M24 -15 L33 -20", null, id === "jersey" ? "#fff7dd" : "#4b194b33", 1.5);
    end();
  }
  transform(0, 0, 0, 1, 1.26);
  shirtFront(c, id, "bare", false, starter);
  p("M-10 -31 Q0 -34 10 -31 Q0 -23 -10 -31Z", "#42255235");
  end();
  end();
}
