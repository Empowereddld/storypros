import test from "node:test";
import assert from "node:assert/strict";
import {
  available,
  books,
  enter,
  fresh,
  record,
  restore,
  walls,
} from "../src/showcase/doorways.ts";
import { finish, equip } from "../src/showcase/model.ts";

test("each real title has exactly one doorway, including the final wall", () => {
  assert.deepEqual(
    walls.flat(),
    books.map((_, i) => i),
  );
  assert.deepEqual(
    walls.map((w) => w.length),
    [3, 3, 3, 2],
  );
});
test("gates are checked again at entry for all three preview settings", () => {
  for (const mode of ["first", "path", "all"] as const) {
    const p = { ...fresh(), mode };
    for (const i of [-1, ...walls.flat(), 11]) {
      const yes = i >= 0 && i < { first: 1, path: 2, all: 11 }[mode];
      assert.equal(available(p, i), yes);
      assert.equal(enter(p, i).player.reader?.book, yes ? i : undefined);
    }
  }
});
test("completion with support unlocks a new story, replay never charges or awards twice", () => {
  let p = enter(fresh(), 1);
  p = record(p, finish(p.player, 1, 6));
  assert.equal(available(p, 2), true);
  assert.equal(available(p, 3), false);
  const improved = record(enter(p, 1), finish(p.player, 1, 0));
  assert.equal(improved.player.stars[1], 3);
  assert.equal(available(improved, 3), false);
  assert.equal(improved.player.coins, 150);
  assert.equal(available({ ...improved, mode: "first" }, 1), false);
  for (const i of [0, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    assert.equal(available(p, i), true);
    const start = enter(p, i);
    p = record(start, finish(start.player, i, 0));
  }
  assert.equal(p.player.coins, 650);
});
test("separate bookmarks survive reload, a wardrobe change, and other story completions", () => {
  let p = fresh();
  for (const i of [0, 1]) {
    p = enter(p, i);
    p = record(p, { ...p.player, reader: { book: i, page: 8 + i, missed: [0] } });
  }
  p = restore(JSON.stringify({ ...p, player: equip(p.player, "plum") }));
  assert.equal(p.player.reader, null);
  assert.equal(enter(p, 0).player.reader?.page, 8);
  assert.equal(p.player.equipped.Tops, "plum");
  const started = enter(p, 1);
  p = record(started, finish(started.player, 1, 1));
  assert.equal(enter(p, 1).player.reader?.page, 0);
  assert.deepEqual(enter(p, 0).player.reader?.missed, [0]);
  assert.equal(p.player.coins, 125);
  assert.deepEqual(restore("invalid"), fresh());
});
