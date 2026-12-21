// Estimate solo arrival times using the same resistance model as a live ride.
const Pacing = (() => {
  const physics = typeof module !== "undefined" ? require("./engine.js") : Engine;
  function simulate(a, r, watts) {
    if (!(watts >= 30 && watts <= 650 && a.len > 0)) throw Error("Power or distance outside model.");
    const steps = Math.min(12000, Math.max(1, Math.ceil(a.len / 15)));
    const times = new Float64Array(steps + 1);
    let d = 0,
      v = 0,
      t = 0,
      i = 1;
    while (i <= steps && t < 72 * 3600) {
      const g = physics.grade(a, d);
      const dt = 0.5;
      const next = physics.speed(v, watts, g, dt, r);
      const dx = ((v + next) * dt) / 2;
      if (dx < 0.00001) return null;
      while (i <= steps && (i * a.len) / steps <= d + dx) {
        times[i] = t + (dt * ((i * a.len) / steps - d)) / dx;
        i++;
      }
      t += dt;
      d += dx;
      v = next;
    }
    if (i <= steps) return null;
    return { watts, seconds: times[steps], times, len: a.len };
  }
  function timeAt(p, d) {
    const n = p.times.length - 1,
      x = Math.min(n, Math.max(0, (d / p.len) * n)),
      i = Math.min(n - 1, Math.floor(x));
    return p.times[i] + (p.times[i + 1] - p.times[i]) * (x - i);
  }
  function solve(a, r, seconds) {
    if (!Number.isFinite(seconds) || seconds < 1 || seconds > 72 * 3600)
      throw Error("Check the target time.");
    let lo = 30,
      hi = 650,
      answer = null;
    while (lo <= hi) {
      const w = Math.floor((lo + hi) / 2),
        p = simulate(a, r, w);
      if (!p || p.seconds > seconds) lo = w + 1;
      else {
        answer = p;
        hi = w - 1;
      }
    }
    return answer;
  }
  function sectors(a, climbs) {
    return climbs
      .map((c, id) => ({ ...c, id }))
      .filter((c) => c.start >= 0 && c.end <= a.len + 0.01 && c.end > c.start);
  }
  function capture(c, old, d, t, dt, w) {
    if (c.endTime != null || d < c.start || d <= old || old >= c.end) return;
    const crossed = (x) => t - dt + (dt * (x - old)) / (d - old);
    if (c.startTime == null) c.startTime = crossed(Math.max(old, c.start));
    const stop = Math.min(c.end, d);
    c.joules = (c.joules || 0) + (w * dt * (stop - Math.max(old, c.start))) / (d - old);
    if (d >= c.end - 0.001) {
      c.endTime = crossed(stop);
      c.sec = c.endTime - c.startTime;
      c.avg = Math.round(c.joules / Math.max(0.01, c.sec));
    }
  }
  return { simulate, timeAt, solve, sectors, capture };
})();
if (typeof module !== "undefined") module.exports = Pacing;
