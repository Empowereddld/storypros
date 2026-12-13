import test from "node:test";
import assert from "node:assert/strict";
import {
  categories,
  starter,
  byId,
  motionFrame,
  hairRows,
  styles,
  eyeShapes,
  danceIds,
  equip,
  finish,
  FINAL_ITEM,
  migrateAvatar,
} from "../src/showcase/model.ts";
import { fresh, restore, completedLibrary, books, wearPreview } from "../src/showcase/doorways.ts";

test("every new avatar is taller in a white tee and black shoes", () => {
  for (const p of [starter(), fresh().player, restore(null).player]) {
    assert.equal(p.build, 1);
    assert.equal(p.equipped.Tops, "white");
    assert.equal(p.equipped.Shoes, "black");
    assert.ok(categories.every((k) => p.owned.includes(p.equipped[k])));
  }
  assert.equal(eyeShapes.length, 6);
  assert.deepEqual(
    hairRows.flat().sort((a, b) => a - b),
    styles.map((_, i) => i),
  );
});
test("every dance and wave settles after two cycles with no idle motion", () => {
  assert.deepEqual(motionFrame("", 555, false), { active: false, fraction: 0 });
  for (const id of ["Wave", ...danceIds]) {
    const loop = id === "Wave" ? 1750 : 2250;
    assert.equal(motionFrame(id, loop * 0.5, false).fraction, 0.5);
    assert.equal(motionFrame(id, loop * 1.5, false).fraction, 0.5);
    assert.equal(motionFrame(id, loop * 2 - 1, false).active, true);
    for (const n of [2, 3, 100]) assert.equal(motionFrame(id, loop * n, false).active, false);
    assert.deepEqual(motionFrame(id, 0, true), motionFrame(id, 850, true));
    assert.equal(motionFrame(id, 900, true).active, false);
  }
});
test("old profiles keep progress and receive a one-time refund for retired actions", () => {
  const p = fresh();
  const base = finish(equip(p.player, "plum"), 0, 1);
  const { Dances, ...rest } = base.equipped;
  const old = {
    ...base,
    build: 2,
    equipped: { ...rest, Moves: "Spin", Shoes: "red" },
    owned: [...base.owned, "Spin", "Glide", "Glide"],
  };
  const migrated = restore(JSON.stringify({ ...p, player: old })).player;
  assert.equal(migrated.coins, base.coins + 60);
  assert.equal(migrated.build, 1);
  assert.equal(migrated.equipped.Tops, "plum");
  assert.equal(migrated.equipped.Shoes, "black");
  assert.equal(migrated.equipped.Dances, "Dance");
  assert.deepEqual(migrated.stars, base.stars);
  assert.deepEqual(migrateAvatar(migrated), migrated);
  for (const id of ["Spin", "Cartwheel", "Glide", "Hero"]) assert.equal(byId[id], undefined);
});
test("the final item can be earned from the existing stories", () => {
  let p = starter();
  for (let i = 0; i < 7; i++) p = finish(p, i, 6);
  assert.equal(p.coins, byId[FINAL_ITEM].price);
  p = equip(p, FINAL_ITEM);
  assert.equal(p.equipped.Extras, FINAL_ITEM);
  assert.equal(p.coins, 0);
  assert.equal(completedLibrary(p), false);
  for (let i = 7; i < books.length; i++) p = finish(p, i, 6);
  assert.equal(completedLibrary(p), true);
});
test("a reader who spent their stars can still claim the final reward after all stories", () => {
  let s = starter();
  for (let i = 0; i < books.length; i++) s = finish(s, i, 1);
  s.coins = 0;
  const p = wearPreview(s, FINAL_ITEM);
  assert.equal(p.equipped.Extras, FINAL_ITEM);
  assert.equal(p.coins, 0);
  assert.deepEqual(wearPreview(p, FINAL_ITEM), p);
  assert.equal(wearPreview(starter(), FINAL_ITEM).owned.includes(FINAL_ITEM), false);
});
