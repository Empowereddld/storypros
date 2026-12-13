import test from "node:test";
import assert from "node:assert/strict";
import { starter, equip, finish, prizes, catalog, categories } from "../src/showcase/model.ts";
import { getStoriesByLevel } from "../src/services/stories.ts";

test("every showcase story has a complete illustrated path and a distinct award", () => {
  const stories = getStoriesByLevel(1);
  assert.equal(prizes.length, stories.length);
  assert.equal(new Set(prizes.map((i) => i[1])).size, stories.length);
  for (const story of stories) {
    assert.equal(story.slides.length, 6);
    assert.equal(story.comprehension_questions.length, 6);
    for (const q of story.comprehension_questions)
      assert.equal(q.options.filter((o) => o.correct).length, 1);
  }
});
test("purchase, equip, swap and re-equip deduct once and leave progress untouched", () => {
  const s = starter();
  assert.equal(new Set(catalog.map((item) => item.id)).size, catalog.length);
  const slots = new Set(catalog.map((item) => item.slot));
  assert.equal(slots.size, categories.length);
  for (const i of catalog) {
    const baseline = { ...s, coins: 1000 };
    const paid = equip(baseline, i.id);
    assert.equal(paid.equipped[i.slot], i.id);
    assert.equal(paid.coins, 1000 - i.price);
    const again = equip(equip(paid, baseline.equipped[i.slot]), i.id);
    assert.equal(again.coins, paid.coins);
    assert.deepEqual(again.stars, {});
    assert.equal(again.owned.filter((id) => id === i.id).length, 1);
    if (i.price) assert.equal(equip({ ...s, coins: i.price - 1 }, i.id).coins, i.price - 1);
  }
  assert.deepEqual(equip(s, "missing"), s);
});
test("supported completion earns a toy, replay improves best stars without duplicating coins", () => {
  const first = finish(starter(), 0, 6);
  assert.equal(first.stars[0], 0);
  assert.ok(0 in first.stars);
  assert.equal(first.coins, 150);
  const improved = finish(first, 0, 0);
  assert.equal(improved.stars[0], 3);
  const replay = finish(improved, 0, 3);
  assert.deepEqual(replay, improved);
  assert.equal(finish(replay, 2, 1).coins, 200);
});
