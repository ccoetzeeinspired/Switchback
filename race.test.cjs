const { test } = require("node:test"),
  assert = require("node:assert/strict");
const R = require("./assets/race"),
  E = require("./assets/engine");
const rider = { weight: 75, bike: 9, position: "Hoods", ftp: 200, height: 179, headwind: 0 };
function simulate(level, len, dt = 0.25) {
  const a = { len, heights: [10, 14, 3, 45, 61, 40, 10] };
  const s = R.start(a, rider, level);
  let v = 0,
    d = 0;
  for (let i = 0; d < len && i < 100000; i++) {
    const draft = R.step(s, dt, d);
    v = E.speed(v, 138, E.grade(a, d), dt, rider, draft);
    d = Math.min(len, d + v * dt);
    R.split(s, d);
    if (i % 100 === 0) {
      assert(draft >= 0 && draft <= 0.29);
      for (const b of s.field) {
        assert(b.reserve >= 0 && b.reserve <= b.capacity);
        assert(b.v >= 0 && b.v <= 32 && b.w >= 0 && b.d <= len);
      }
      const visible = R.visible(s, d);
      for (const b of visible)
        for (const p of visible)
          if (b.id !== p.id && b.lane === p.lane) assert(Math.abs(b.d - p.d) > 2.49);
    }
  }
  assert.equal(d, len);
  return R.results(s, d);
}
test("Group racing is repeatable, recorded at finish and bounded", () => {
  const r = simulate("club", 6000);
  assert.deepEqual(r, simulate("club", 6000));
  assert(r.done && r.standings.length === 8 && r.splits.length === 6);
  assert.equal(r.place, r.standings.filter((x) => x.finish !== null).length + 1);
  assert(r.draftTime > 0);
});
test("Stronger fields beat the same rider more often", () => {
  assert(simulate("elite", 3500).place > simulate("social", 3500).place);
});
test("Rest and solo modes do not invent a race result", () => {
  assert.equal(R.start({}, rider, "off"), null);
  assert.equal(R.results(null, 100), null);
  const s = R.start({ len: 500, heights: [0, 0] }, rider, "club");
  R.step(s, 1, 0);
  assert.equal(R.results(s, 10).done, false);
  assert.equal(R.rank(s, 0), 9);
});
test("Finish times lock even if the player stops", () => {
  const s = R.start({ len: 300, heights: [0, 0] }, rider, "race");
  for (let i = 0; i < 200; i++) R.step(s, 0.5, 0);
  const saved = R.results(s, 0);
  assert(saved.standings.every((b) => b.finish > 0));
  for (let i = 0; i < 100; i++) R.step(s, 0.5, 0);
  assert.deepEqual(saved.standings, R.results(s, 0).standings);
});
