const { test } = require("node:test"),
  assert = require("node:assert/strict");
const P = require("./assets/pacing");
const rider = { weight: 75, bike: 9, height: 178, position: "Hoods", headwind: 0 };
const a = { len: 108870, heights: [0, 100, 180, 10, 150, 56, 0, 170, 30, 70, 0] };
test("A steady rider and the inverse time solver agree to one watt", () => {
  const p = P.simulate(a, rider, 175);
  const target = P.solve(a, rider, p.seconds);
  assert.equal(target.watts, 175);
  assert(P.timeAt(p, 0) === 0 && P.timeAt(p, a.len) === p.seconds);
  assert(p.times.every((v, i) => !i || v > p.times[i - 1]));
  assert(P.simulate(a, { ...rider, headwind: 6 }, 175).seconds > p.seconds);
});
test("Impossible and malformed goals do not set phantom targets", () => {
  assert.equal(P.solve(a, rider, 30), null);
  assert.throws(() => P.solve(a, rider, NaN));
  assert.throws(() => P.simulate(a, rider, 0));
});
test("Segment timing interpolates wheel crossings and integrates watts", () => {
  const c = { start: 4, end: 17 };
  P.capture(c, 0, 10, 1, 1, 100);
  P.capture(c, 10, 20, 2, 1, 200);
  assert.equal(c.startTime, 0.4);
  assert.equal(c.endTime, 1.7);
  assert.equal(c.avg, 154);
  P.capture(c, 20, 30, 3, 1, 400);
  assert.equal(c.avg, 154);
});
