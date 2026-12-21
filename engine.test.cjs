const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  E = require("./assets/engine");
const rider = { weight: 75, height: 175, bike: 10, headwind: 0, position: "Hoods" };
const rows = (n, f) => Array.from({ length: n }, (_, i) => [i, 0, f(i), 84, 8, 0, 0, 130]);
function roll(v, w, g, s, r = rider, d = 0, dt = 0.25) {
  for (let i = 0; i < Math.round(s / dt); i++) v = E.speed(v, w, g, dt, r, d);
  return v;
}
test("No motion without energy on flat roads. No negative velocity.", () => {
  assert.equal(roll(0, 0, 0, 30), 0);
  assert.equal(roll(8, 0, 7, 30), 0);
  assert(roll(0, 0, -5, 15) > 3);
  assert(roll(8, 0, 0, 10) < 8);
});
test("Mass matters uphill, headwind slows rides, draft reduces drag", () => {
  const base = roll(0, 170, 0, 60);
  assert(roll(0, 170, 7, 60, { ...rider, weight: 90 }) < roll(0, 170, 7, 60));
  assert(roll(0, 170, 0, 60, { ...rider, headwind: 12 }) < base);
  assert(roll(0, 170, 0, 60, rider, E.draft(3)) > base);
  assert.equal(E.draft(-3), 0);
  assert.equal(E.draft(13), 0);
});
test("Time step convergence, extreme grades and long rides remain bounded", () => {
  assert(Math.abs(roll(0, 120, 3, 40, rider, 0, 0.1) - roll(0, 120, 3, 40, rider, 0, 0.02)) < 0.03);
  let v = 0,
    m = 0;
  for (let i = 0; i < 36000; i++) {
    v = E.speed(v, 190, 8 * Math.sin(i / 540), 1, rider);
    m += v;
    assert(v >= 0 && v <= 32);
  }
  assert(m > 100000);
});
test("Every gear advances, simulation stays within its declared limits", () => {
  let before = -601;
  for (let i = 1; i <= 24; i++) {
    const x = E.load(0, i, 50);
    assert(x > before);
    before = x;
  }
  assert.equal(E.load(0, 12, 100), 0);
  assert.equal(E.load(-20, 1, 100), -600);
  assert.equal(E.load(20, 24, 100), 800);
  for (let p = -20; p <= 20; p++)
    for (let g = 1; g <= 24; g++) assert(E.load(p, g, 100) >= -600 && E.load(p, g, 100) <= 800);
});
test("Gradient smoothing preserves linear climbs and softens transitions", () => {
  const a = { len: 100, heights: [0, 5, 10, 5, 0] };
  assert.equal(E.grade(a, 0), 20);
  assert.equal(E.grade(a, 50), 0);
  assert.equal(E.grade(a, 100), -20);
});
test("1 hour at FTP, 100 load, no drift, best efforts, cadence bins", () => {
  let a = E.metrics(
    rows(3600, () => 200),
    200,
    3600,
  );
  assert.equal(a.np, 200);
  assert.equal(a.load, 100);
  assert.equal(a.intensity, 1);
  assert.equal(a.drift, 0);
  assert.equal(a.best[1200], 200);
  assert.equal(a.bins[3], 3600);
  assert.equal(a.hr, 130);
});
test("Excludes short efforts and zero cadence, handles missing HR", () => {
  let a = E.metrics([[0, 0, 100, 0]], 180, 1);
  assert.equal(a.load, null);
  assert.equal(a.hr, null);
  assert.equal(a.rpm, null);
  assert.deepEqual(a.best, {});
});
test("Moving power rewards sustained intensity and includes coasting", () => {
  let a = E.metrics(
    rows(120, (i) => (i < 60 ? 0 : 200)),
    200,
    120,
  );
  assert(a.np > 100 && a.np < 200);
  assert.equal(a.best[120], 100);
  assert.equal(a.best[60], 200);
});
test("Training, achievements and milestones exclude simulated and future rides", () => {
  const now = new Date(2026, 11, 20, 17).getTime(),
    r = {
      started: now,
      mode: "KICKR",
      km: "35.15",
      ascent: 300,
      sec: 4500,
      analysis: { load: 53, best: { 5: 321 } },
    };
  let a = E.report(
    [r, { ...r, mode: "Demo" }, { ...r, started: now + 1 }, { ...r, started: now - 8 * 86400000 }],
    now,
  );
  assert.equal(a.km, 35.15);
  assert.equal(a.total, 70.3);
  assert.equal(a.previous, 53);
  assert.equal(a.best[5], 321);
});
test("Calendar respects frequency and all workouts obey bounds", () => {
  for (const goal of ["speed", "base", "climb"])
    for (const n of [2, 3, 4, 5]) {
      const cal = E.calendar(goal, n);
      assert.equal(cal.length, n * 8);
      assert.equal(new Set(cal.map((x) => x.day)).size, cal.length);
      for (let x of cal) {
        const w = E.routine(x.id, x.scale);
        assert.equal(w.len, w.ends.at(-1));
        assert(w.len <= 21600);
      }
    }
});
test("Workout ramps hit both endpoints and reject invalid values", () => {
  assert.deepEqual(E.compile("test", [[3, 0.5, 1]]).heights, [0.5, 0.75, 1]);
  for (let segment of [
    [-2, 1],
    [21601, 0.2],
    [10, 0],
    [1, Infinity],
    [NaN, 0.2],
  ])
    assert.throws(() => E.compile("bad", [segment]));
});

test("English workouts resolve repetition, power units, recovery and cadence", () => {
  const plan = E.describe(
    "Warm up 5 minutes at 50%, 4x 90s @ 200W at 90rpm with 1 min at 55% FTP then cool down 3 min at 40%",
    200,
  );
  assert.equal(plan.len, 1080);
  assert.equal(plan.blocks.length, 10);
  assert.equal(plan.blocks[1][3], 90);
  assert.equal(plan.heights[300], 1);
  assert.equal(plan.heights[390], 0.55);
});
test("Invalid descriptions do not produce partial workouts", () => {
  for (const s of [
    "5 min at 40%, hello",
    "1000x 20s at 100w",
    "1m at 400%",
    "1m at 50% at 500rpm",
    "0 min at 100w",
    "1m at 60% then",
  ])
    assert.throws(() => E.describe(s, 200));
});
test("A low-powered rider can restart on a steep pitch without rolling backwards", () => {
  assert(roll(0, 122, 10, 30) > 1.2);
  assert(roll(0, 50, 18, 30) > 0.25);
  assert.equal(roll(1, 0, 12, 5), 0);
});
