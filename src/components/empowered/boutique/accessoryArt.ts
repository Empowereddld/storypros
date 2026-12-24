import { pens } from "../village/pens";
import { byId } from "@/services/outfit";
import { headphones } from "./gestures";
import { star, wreath, goggles, jet } from "./wardrobeArt";

// Product swatches are centred on the item so faces and hair never obscure a choice.
export function drawAccessory(c: CanvasRenderingContext2D, id: string) {
  const { p, glint, oval, box, grad, transform, end } = pens(c);
  const { width, height } = c.canvas;
  transform(width / 2, height / 2, 0, Math.min(width / 93, height / 76));
  const color = byId[id].color;

  if (byId[id].slot === "Shoes") {
    for (const i of [0, 1]) {
      transform(i * 10 - 5, -7 + i * 18, -0.04);
      if (id === "boots" || id === "violet") {
        p(
          "M-21 -18H4L3 -1Q23 0 23 13L-21 13Z",
          grad(-18, 13, color, color, "#663867"),
          "#42326488",
          1.6,
        );
        box(-22, -20, 28, 6, 2, "#ffe692", "#60447244", 1);
        glint(-9, -7, 5, "#fff3be");
      } else {
        p(
          "M-24 -9Q-19 -4 -13 -6L-3 -12Q3 -15 7 -4L21 1Q26 4 25 11H-23Z",
          grad(-11, 10, color, color, "#45275e"),
          "#35204199",
          1.7,
        );
        p("M-23 -9Q-15 0 -3 -12", null, "#fffce5", 3);
        p("M-21 1L-14 5 -5 1", null, "#ffffffaa", 2);
        for (let i = 0; i < 3; i++)
          p("M" + (-1 + 4 * i) + " " + (-6 + 2 * i) + "l-2 4", null, "#fffef7", 2);
        if (id === "blush")
          p("M-1 -5L-11 -12 -10 -5 -1 -5 7 -14 10 -7Z", "#ffc3d0", "#972a5f", 1.3);
        if (id === "bolt") p("M-21 4 L-8 -3 -10 2 -2 1 -17 8 -14 3Z", "#ffda3d");
      }
      box(-24, 8, 50, 6, 2.7, "#fffdeb", "#4d335480", 1);
      if (id === "skate")
        for (const x of [-16, 15]) oval(x, 16, 5.6, 5.6, "#24254b", "#ffe061", 1.8);
      end();
    }
  } else if (id === "cat") {
    p("M-26 19C-32 -21 32 -21 26 19", null, "#623084", 6);
    p("M-26 19C-32 -21 32 -21 26 19", null, "#c386ed", 2);
    for (const i of [-1, 1]) {
      transform(i * 22, -15, 0.28 * i, i, 1);
      p("M-11 5Q-5 -3 4 -17Q15 -9 10 15Z", "#67306f", "#512e67", 2);
      p("M-5 4L4 -9 6 9Z", "#ff92ba");
      end();
    }
  } else if (id === "cap") {
    p("M-28 8Q-28 -22 -2 -22Q18 -23 21 9Z", grad(-22, 9, "#63b6fe", "#3259d3"), "#34418d", 1.8);
    p("M-6 -21Q-16 -12 -12 8", null, "#20388488", 1.3);
    p("M-28 9Q11 5 19 7 Q42 8 32 16Q24 20 9 13L-26 15Z", "#1a48b1", "#302878", 1.8);
    oval(-3, -23, 4, 2, "#ffb935");
    star(c, 6, -6, 0.82, "#ffe55d");
  } else if (id === "blooms") {
    transform(0, 14, 0, 0.9);
    p("M-32 -15Q-29 20 33 -15", null, "#309268", 3.4);
    wreath(c);
    end();
  } else if (id === "crown") {
    p(
      "M-25 14L-31 -19 -12 -5 0 -22 12 -5 31 -19 25 14Z",
      grad(-22, 14, "#ffe45a", "#ffce28", "#f28716"),
      "#d8800d",
      1.7,
    );
    box(-26, 10, 52, 8, 4, "#ffbd29", "#e78310", 1.5);
    for (const i of [-1, 0, 1])
      oval(30 * i, i === 0 ? -22 : -19, 3.8, 3.8, "#ffcd2a", "#e88912", 1.5);
    p("M-6 1 L0 -6 6 1 0 8Z", "#ac52cf", "#fff7a6", 1.3);
  } else if (id === "beanie") {
    oval(0, -21, 10, 10, "#ffbe3a", "#aa5935", 1.2);
    p("M-23 10Q-25 -17 0 -17Q25 -17 23 10Z", grad(-11, 8, "#ff9782", "#e14335"), "#932e34", 1.8);
    for (const i of [-1, 0, 1]) p("M" + i * 7 + " -14 l" + i * 5 + " 23", null, "#ba304755", 2);
    box(-26, 5, 52, 15, 5, "#ffac24", "#b24d21", 1.6);
    star(c, 10, 12, 0.65);
  } else if (id === "chef") {
    box(-20, -11, 40, 31, 4, "#fff7e9", "#b2a2ce", 1.7);
    p(
      "M-20 0 C-38 -5 -27 -25 -11 -19 C-5 -33 7 -32 14 -19 C35 -21 33 -2 20 0",
      "#fffefa",
      "#b2a2ce",
      1.7,
    );
    p("M-18 12H18", null, "#ddcbdf", 2);
  } else if (id === "rocket") {
    transform(0, -2, 0, 0.57);
    jet(c);
    end();
  } else if (id === "phones") {
    transform(0, 6, 0, 0.78);
    headphones(c);
    end();
  } else if (id === "wings") {
    for (const i of [-1, 1]) {
      transform(0, 0, 0, i, 1);
      p(
        "M1 0 Q5 -19 29 -22Q39 -10 21 3 Q30 22 17 22Q5 18 1 0Z",
        grad(-22, 22, "#ffaadf", "#b784fa", "#88def5"),
        "#7c4bc7",
        1.5,
      );
      p("M3 2L25 -12M3 3L17 13", null, "#ffe9fe", 1.6);
      glint(16, -9, 6, "#fffce1");
      end();
    }
    oval(0, 0, 4.4, 8, "#ffe14c", "#d8954d", 1.5);
  } else if (id === "bag") {
    box(-10, -25, 20, 9, 4, null, "#027689", 3);
    box(-23, -20, 46, 44, 12, grad(-20, 21, "#2fe4c8", "#1396a7"), "#156773", 2);
    box(-18, -1, 36, 21, 6, "#4be1cc", "#156773", 1.6);
    p("M-18 6H18", null, "#fff6df", 2);
    star(c, 0, -10, 0.72);
  } else if (id === "goggles") {
    transform(0, 24, 0, 0.9);
    goggles(c);
    end();
  } else if (id === "bow") {
    for (const i of [-1, 1]) {
      transform(0, 0, 0, i, 1);
      p("M4 -3L18 21 10 17 5 24 0 4Z", "#ce326e", "#992459", 1.2);
      p("M1 1Q25 -32 30 -12 Q39 19 9 7Z", grad(-16, 8, "#ffa6cb", "#ff448b"), "#b43465", 1.6);
      p("M6 0L17 -5", null, "#b5346d", 2);
      end();
    }
    box(-7, -7, 14, 15, 5, "#ffce5a", "#be5e25", 1.5);
  } else if (id === "scarf") {
    box(-9, -9, 14, 34, 3, "#ed4e56", "#993254", 1);
    box(7, -8, 14, 31, 3, "#ff7777", "#993254", 1);
    box(-27, -18, 54, 18, 7, "#ed4e56", "#99294f", 2);
    p("M-22 -12H23", null, "#ffd480", 3);
  } else {
    oval(0, 0, 17, 17, null, "#9e89c5", 3);
    p("M-11 11L11 -11", null, "#9e89c5", 3);
  }
  end();
}
