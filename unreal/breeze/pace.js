// Solo planning only. The returned watts are estimates, never trainer commands.
(function (make) {
  if (typeof module !== "undefined" && module.exports) {
    const base = ["./", "../../out/breeze-client/assets/", "../../out/works-client/assets/", "../../assets/"]
      .find(dir => {
        try { require.resolve(dir + "engine.js"); require.resolve(dir + "pacing.js"); return true; }
        catch { return false; }
      });
    module.exports = make(require(base + "engine.js"), require(base + "pacing.js"));
  } else window.PaceWind = make(Engine, Pacing);
})(function (physics, pacing) {
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  function plan(track, profile, watts) {
    if (!Number.isFinite(watts) || !Number.isFinite(track.len)) throw Error("Invalid power or distance");
    const flat = pacing.simulate(track, profile, watts);
    if (!flat) return null;
    const count = clamp(Math.ceil(track.len / 1800), 5, 12);
    const boundaries = Array.from({length: count + 1}, (_, i) => track.len * (i / count));
    const baseline = boundaries.slice(1).map((end, i) => ({
      start: boundaries[i], end, watts,
      seconds: pacing.timeAt(flat, end) - pacing.timeAt(flat, boundaries[i])
    }));
    const steady = {flatSeconds: flat.seconds, seconds: flat.seconds, avg: watts, sections: baseline};
    if (track.len < 200 || watts <= 30 || watts >= 650) return steady;

    // Probe the change in speed at a common reference velocity. This captures
    // grade, directional wind and bike drag without treating launch as a climb.
    const load = baseline.map(({start, end}) => {
      let sum = 0;
      for (let j = 0; j < 16; j++) {
        const d = start + (end - start) * ((j + .5) / 16);
        const v = physics.speed(9, watts, physics.grade(track, d), .5, profile, 0, track, d);
        sum += 9 - v;
      }
      return sum / 16;
    });
    const spread = Math.max(...load) - Math.min(...load);
    if (!(spread > .002)) return steady;
    const centre = load.reduce((a, b) => a + b, 0) / count;
    const factors = load.map(x => Math.tanh((x - centre) / .14));
    const capacity = Math.min(55, watts * .19, watts - 30, 650 - watts);

    // Match Pacing.simulate's .5 s integration and linear final crossing.
    // Split a step at each boundary to bill exactly the elapsed time per target.
    function trial(amplitude, offset) {
      const sections = baseline.map((s, i) => ({
        ...s, seconds: 0, watts: watts + clamp(amplitude * factors[i] + offset, -capacity, capacity)
      }));
      let v = 0, d = 0, seconds = 0, k = 0;
      while (k < count) {
        const section = sections[k];
        const g = physics.grade(track, d);
        const next = physics.speed(v, section.watts, g, .5, profile, 0, track, d);
        const dx = (v + next) * .25;
        if (!(dx >= .00001) || seconds >= 72 * 3600) return null;
        if (d + dx >= section.end) {
          const f = (section.end - d) / dx;
          section.seconds += .5 * f;
          seconds += .5 * f;
          d = section.end;
          v += f * (next - v);
          k++;
        } else {
          d += dx;
          v = next;
          seconds += .5;
          section.seconds += .5;
        }
      }
      const avg = sections.reduce((sum, s) => sum + s.watts * s.seconds, 0) / seconds;
      return {flatSeconds: flat.seconds, seconds, avg, sections};
    }

    let best = steady;
    for (const amplitude of [capacity * .9, capacity * .38]) {
      let offset = -amplitude * factors.reduce((sum, f, i) => sum + f * baseline[i].seconds, 0) / flat.seconds;
      for (let iteration = 0; iteration < 6; iteration++) {
        const result = trial(amplitude, offset);
        if (!result) break;
        const error = result.avg - watts;
        // Bias the tolerance below target to avoid claiming faster times by
        // overspending the comparison budget, even at fractional watts.
        if (error <= 1e-8 && error >= -.02) {
          if (result.seconds + .15 < best.seconds) best = result;
          break;
        }
        offset -= error + .005;
      }
    }
    return best;
  }
  return {plan};
});
