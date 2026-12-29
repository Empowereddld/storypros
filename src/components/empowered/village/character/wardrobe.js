// The shop owns prices and purchases. Only render its current validated outfit.
import * as T from "three";
import { byId, FINAL_ITEM } from "@/services/outfit";
import { drawAccessory } from "../../boutique/accessoryArt";
import { storyWings } from "../../boutique/customArt";
import { shirtFront } from "../../boutique/paint";

export function shirtColour(look) {
  const top = look.equipped?.Tops;
  return top && top !== "sun" ? byId[top]?.color : undefined;
}
export function shoeColour(look) {
  const shoe = look.equipped?.Shoes;
  return shoe && shoe !== "red" ? byId[shoe]?.color : undefined;
}

// Reuse the shop illustrator's motifs on the fabric and the wings.
function print(parent, draw, x, y, z, width, height, curve = 0) {
  const surface = document.createElement("canvas");
  surface.width = surface.height = 384;
  draw(surface.getContext("2d"));
  const texture = new T.CanvasTexture(surface);
  texture.colorSpace = T.SRGBColorSpace;
  const panel = new T.PlaneGeometry(width, height, 24, 1);
  const pos = panel.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setZ(i, -curve * pos.getX(i) ** 2);
  }
  const m = new T.Mesh(
    panel,
    new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      alphaTest: 0.02,
    }),
  );
  m.position.set(x, y, z);
  parent.add(m);
}
function solid(parent, geometry, color, x, y, z) {
  const m = new T.Mesh(geometry, new T.MeshStandardMaterial({ color, roughness: 0.75 }));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function oval(parent, color, x, y, z, w, h, d) {
  const m = solid(parent, new T.SphereGeometry(1, 24, 16), color, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
export function dressModel(head, body, look) {
  if (!look.equipped) return;
  const { Tops: top, Hats: hat, Extras: extra } = look.equipped;
  if (hat === "cap" || hat === "beanie" || hat === "chef") {
    const cap = hat === "cap",
      hatCol = byId[hat].color;
    const crown = solid(
      head,
      new T.SphereGeometry(1, 40, 22, 0, Math.PI * 2, 0, Math.PI * 0.54),
      hatCol,
      0,
      0.31,
      -0.045,
    );
    crown.scale.set(0.785, 0.59, 0.79);
    if (cap) {
      oval(head, "#244da8", 0, 0.25, 0.57, 0.745, 0.053, 0.47);
      oval(head, "#ffc644", 0, 0.91, 0, 0.061, 0.042, 0.061);
    } else if (hat === "beanie") {
      oval(head, "#ffbd3a", 0, 0.91, 0, 0.156, 0.156, 0.156);
      solid(head, new T.CylinderGeometry(0.805, 0.815, 0.15, 44), "#ffb332", 0, 0.29, -0.045);
    } else {
      for (const i of [-1, 0, 1])
        oval(head, "#fffcf6", i * 0.405, 0.76 - 0.08 * Math.abs(i), 0, 0.39, 0.345, 0.695);
      solid(head, new T.CylinderGeometry(0.795, 0.8, 0.36, 44), "#fff9ee", 0, 0.46, -0.04);
    }
  } else if (hat !== "none") {
    print(
      head,
      (c) => drawAccessory(c, hat),
      0,
      hat === "blooms" ? 0.41 : 0.6,
      0.73,
      1.99,
      1.64,
      0.44,
    );
  }
  if (extra === "phones") {
    for (const i of [-1, 1]) {
      oval(head, "#38226a", i * 0.692, -0.017, 0.112, 0.14, 0.25, 0.233);
      oval(head, "#9b68fb", i * 0.755, -0.017, 0.112, 0.13, 0.2, 0.189);
    }
    const arc = new T.TorusGeometry(0.74, 0.049, 10, 48, Math.PI);
    solid(head, arc, "#7142b8", 0, 0.093, 0.18);
  } else if (extra === "scarf") {
    oval(body, "#eb415d", 0, 1.026, 0.01, 0.306, 0.106, 0.286);
    oval(body, "#ff576b", 0.162, 0.825, 0.256, 0.08, 0.24, 0.048).rotation.z = 0.15;
  } else if (extra === "bow" || extra === "goggles") {
    const bow = extra === "bow";
    print(
      head,
      (c) => drawAccessory(c, extra),
      bow ? -0.435 : 0,
      bow ? 0.43 : 0.238,
      0.765,
      bow ? 0.97 : 1.67,
      bow ? 0.8 : 1.37,
      0.22,
    );
  } else if (extra === FINAL_ITEM) {
    print(
      body,
      (c) => {
        c.translate(192, 305);
        c.scale(2, 2);
        storyWings(c, 0);
      },
      0,
      0.635,
      -0.371,
      3.24,
      3.24,
    );
  } else if (extra === "bag" || extra === "wings" || extra === "rocket") {
    const width = extra === "wings" ? 3.62 : extra === "rocket" ? 2.39 : 1.95;
    print(body, (c) => drawAccessory(c, extra), 0, 0.604, -0.337, width, width * 0.81);
    if (extra === "bag" || extra === "rocket") {
      for (const s of [-1, 1])
        oval(
          body,
          extra === "bag" ? "#2fa99d" : "#3e4071",
          s * 0.227,
          0.618,
          0.162,
          0.051,
          0.381,
          0.056,
        );
    }
  }
  if (top === "star") {
    const cape = solid(
      body,
      new T.CylinderGeometry(0.345, 0.604, 1.5, 32, 1, true, Math.PI * 0.44, Math.PI * 1.12),
      "#cc2649",
      0,
      0.2,
      -0.183,
    );
    cape.material.side = T.DoubleSide;
  }
  if (top === "moon" || top === "petal") {
    const skirt = solid(
      body,
      new T.CylinderGeometry(0.319, 0.568, 0.683, 48),
      byId[top].color,
      0,
      -0.128,
      0,
    );
    skirt.scale.z = 0.85;
    solid(body, new T.CylinderGeometry(0.557, 0.573, 0.044, 48), "#ffde9e", 0, -0.45, 0).scale.z =
      0.855;
  }
  if (shirtColour(look)) {
    print(
      body,
      (c) => {
        c.translate(192, 312);
        c.scale(8.4, 8.4);
        shirtFront(c, top, extra, false);
      },
      0,
      0.53,
      0.255,
      0.703,
      0.972,
      1.33,
    );
  }
}
