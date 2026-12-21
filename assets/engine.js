// Shared, deterministic calculations. All distances are metres, times seconds.
const Engine = (() => {
  const limit = (x, min, max) => Math.max(min, Math.min(max, x));
  function grade(a, d) {
    if (a.blocks) return 0;
    const h = a.heights,
      step = a.len / (h.length - 1);
    const sample = (x) => {
      const k = limit(x / step, 0, h.length - 1),
        i = Math.floor(k);
      return h[i] + ((h[i + 1] ?? h[i]) - h[i]) * (k - i);
    };
    const x = Math.max(0, d - 14),
      y = Math.min(a.len, d + 14);
    return y > x ? limit((100 * (sample(y) - sample(x))) / (y - x), -20, 20) : 0;
  }
  function load(g, gear, difficulty) {
    // Progressive steps give finer changes near neutral. Preserve the previous load limits.
    const step = limit(gear, 1, 24) - 12;
    return limit(
      Math.round(g * limit(difficulty, 0, 100) + Math.sign(step) * 480 * (1.07 ** Math.abs(step) - 1)),
      -600,
      800,
    );
  }
  function draft(gap) {
    return gap < 0.7 || gap > 12 ? 0 : 0.29 * Math.exp(-(gap - 0.7) / 5);
  }
  function speed(v, p, g, dt, r, drafting = 0) {
    const m = r.weight + r.bike,
      wind = r.headwind / 3.6;
    const area =
      ({ Upright: 0.48, Hoods: 0.34, Drops: 0.29, Aero: 0.235 }[r.position] || 0.34) *
      (r.height / 175) ** 1.25 *
      (r.weight / 75) ** 0.35;
    const resistance = (m * 9.80665 * (0.005 + g / 100)) / Math.hypot(1, g / 100);
    const steps = Math.max(1, Math.ceil(dt / 0.05));
    for (let i = 0; i < steps; i++) {
      let air = v + wind;
      // Implicit power integration avoids a stall at low speed on steep roads.
      // Solve vNext = coast + power * dt / (mass * vNext) for the positive root.
      const h = dt / steps,
        drag = 0.6125 * area * air * Math.abs(air) * (1 - limit(drafting, 0, 0.35));
      const coast = v - ((resistance + drag) * h) / (m + 1.25);
      const drive = (0.965 * Math.max(0, p) * h) / (m + 1.25);
      const next = (coast + Math.sqrt(coast * coast + 4 * drive)) / 2;
      v = limit(v + limit(next - v, -4 * h, 2 * h), 0, 32);
    }
    return v;
  }
  const effortDurations = [5, 15, 30, 60, 120, 300, 600, 1200, 1800, 3600];
  function metrics(rows, ftp, duration) {
    let sum = 0,
      p4 = 0,
      hr = 0,
      nhr = 0,
      maxHR = 0,
      rpm = 0,
      nrpm = 0;
    let half = [
        [0, 0, 0],
        [0, 0, 0],
      ],
      best = {},
      bins = [0, 0, 0, 0, 0],
      powers = [];
    const n = Math.min(rows.length, Math.floor(duration));
    for (let i = 0; i < n; i++) {
      const w = rows[i][2] || 0,
        c = rows[i][3] || 0,
        b = rows[i][7] || 0;
      powers.push(w);
      sum += w - (powers[i - 30] || 0);
      if (i >= 29) p4 += (sum / 30) ** 4;
      if (c > 0) {
        rpm += c;
        nrpm++;
        bins[Math.min(4, Math.floor(Math.max(0, c - 50) / 10))]++;
      }
      if (b > 0) {
        hr += b;
        nhr++;
        maxHR = Math.max(maxHR, b);
        const part = half[i < n / 2 ? 0 : 1];
        part[0] += w;
        part[1] += b;
        part[2]++;
      }
    }
    for (let d of effortDurations) {
      if (n < d) break;
      let roll = 0,
        top = 0;
      for (let i = 0; i < n; i++) {
        roll += powers[i] - (powers[i - d] || 0);
        top = Math.max(top, roll);
      }
      best[d] = Math.round(top / d);
    }
    let np = n >= 30 ? (p4 / (n - 29)) ** 0.25 : null;
    let intensity = np !== null && ftp > 0 ? np / ftp : null;
    let drift =
      n >= 1200 && half.every((x) => x[2] > 0.4 * n && x[0] > 0)
        ? 100 * (1 - half[1][0] / half[1][1] / (half[0][0] / half[0][1]))
        : null;
    return {
      np: np === null ? null : Math.round(np),
      intensity,
      load: intensity === null ? null : (duration / 36) * intensity ** 2,
      best,
      bins,
      rpm: nrpm ? Math.round(rpm / nrpm) : null,
      hr: nhr ? Math.round(hr / nhr) : null,
      maxHR,
      drift,
    };
  }
  function daysAgo(time, now) {
    const day = (t) => {
      let d = new Date(t);
      return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    };
    return Math.round((day(now) - day(time)) / 86400000);
  }
  function report(history, now = Date.now()) {
    let rides = history.filter((r) => r.mode === "KICKR" && r.started > 0 && r.started <= now);
    const days = Array.from({ length: 28 }, () => ({ sec: 0, km: 0, m: 0, load: 0 }));
    let total = 0,
      up = 0,
      longest = 0,
      best = {},
      bestRide = {};
    for (let r of rides) {
      let age = daysAgo(r.started, now),
        km = +r.km || 0;
      total += km;
      up += r.ascent || 0;
      longest = Math.max(longest, km);
      if (age >= 0 && age < 28) {
        const day = days[27 - age];
        day.km += km;
        day.sec += r.sec;
        day.m += r.ascent || 0;
        day.load += r.analysis?.load || 0;
      }
      for (let [t, w] of Object.entries(r.analysis?.best || {}))
        if (w > (best[t] || 0)) {
          best[t] = w;
          bestRide[t] = r.started;
        }
    }
    const sum = (key, start = -7, end = 28) => days.slice(start, end).reduce((n, d) => n + d[key], 0);
    return {
      total,
      up,
      longest,
      best,
      bestRide,
      days,
      count: rides.length,
      km: sum("km"),
      sec: sum("sec"),
      m: sum("m"),
      load: sum("load"),
      previous: sum("load", -14, -7),
      recent: sum("load", -2),
    };
  }
  const repeat = (n, a) => Array.from({ length: n }, () => a).flat();
  const workouts = [
    [
      "Reset",
      "Recovery",
      [
        [3, 0.45],
        [14, 0.54],
        [3, 0.45],
      ],
    ],
    [
      "Base miles",
      "Endurance",
      [
        [5, 0.5],
        [30, 0.67],
        [5, 0.48],
      ],
    ],
    [
      "Rolling tempo",
      "Tempo",
      [
        [6, 0.5],
        ...repeat(3, [
          [6, 0.82],
          [3, 0.6],
        ]),
        [5, 0.48],
      ],
    ],
    [
      "Twin peaks",
      "Sweet spot",
      [
        [8, 0.55],
        [10, 0.9],
        [5, 0.52],
        [10, 0.9],
        [7, 0.5],
      ],
    ],
    [
      "The line",
      "Threshold",
      [
        [10, 0.55],
        ...repeat(3, [
          [6, 1],
          [4, 0.52],
        ]),
        [5, 0.5],
      ],
    ],
    [
      "Five by three",
      "VO₂ intervals",
      [
        [10, 0.55],
        ...repeat(5, [
          [3, 1.12],
          [3, 0.5],
        ]),
        [6, 0.45],
      ],
    ],
    [
      "Accelerations",
      "Short efforts",
      [
        [10, 0.55],
        ...repeat(6, [
          [0.25, 1.35],
          [2.75, 0.55],
        ]),
        [6, 0.48],
      ],
    ],
    [
      "Long coast",
      "Endurance",
      [
        [10, 0.5],
        [55, 0.68],
        [10, 0.5],
      ],
    ],
    [
      "Cadence ladder",
      "Technique",
      [
        [5, 0.52, 75],
        [4, 0.62, 80],
        [4, 0.62, 90],
        [4, 0.62, 95],
        [4, 0.62, 85],
        [4, 0.5, 75],
      ],
    ],
    [
      "Twenty minute check",
      "Paced effort",
      [
        [10, 0.5],
        [20, 1],
        [5, 0.45],
      ],
    ],
  ];
  function routine(id, scale = 1) {
    let [name, kind, steps] = workouts[id];
    return compile(
      name,
      steps.map(([min, f, c]) => [Math.max(1, Math.round(min * scale * 60)), f, f, c]),
      kind,
    );
  }
  function compile(name, segments, kind = "Imported") {
    let heights = [],
      blocks = [],
      ends = [];
    for (let [seconds, a, b = a, rpm] of segments) {
      if (
        !Number.isInteger(seconds) ||
        seconds < 1 ||
        heights.length + seconds > 21600 ||
        !(a >= 0.1 && a <= 2.5 && b >= 0.1 && b <= 2.5)
      )
        throw Error("Use 1 s to 6 h total and 10–250% FTP.");
      for (let i = 0; i < seconds; i++) heights.push(a + ((b - a) * i) / Math.max(1, seconds - 1));
      blocks.push([seconds / 60, a, b, rpm]);
      ends.push(heights.length);
    }
    if (!heights.length) throw Error("No supported workout steps.");
    return {
      name: String(name).slice(0, 60),
      type: "Forest",
      kind,
      len: heights.length,
      heights,
      blocks,
      ends,
      custom: true,
    };
  }
  function calendar(goal, frequency) {
    const slots = { 2: [1, 5], 3: [1, 3, 5], 4: [0, 2, 4, 6], 5: [0, 1, 3, 4, 6] }[frequency];
    const schedule = [];
    for (let week = 0; week < 8; week++) {
      const rest = week === 3 || week === 7;
      const ids = rest
        ? [0, 8, 0, 1, 1]
        : goal === "climb"
          ? [3, 2, 8, 0, 7]
          : goal === "speed"
            ? [4, 5, 8, 0, 1]
            : [1, 2, 8, 0, 7];
      slots.forEach((weekday, j) => {
        const id = j === slots.length - 1 ? ids[4] : ids[j];
        schedule.push({ day: week * 7 + weekday, id, scale: rest ? 0.75 : 0.8 + week * 0.05 });
      });
    }
    return schedule;
  }
  // Parse complete phrases only. Never silently skip an unknown interval.
  function describe(text, ftp) {
    const blocks = [];
    function step(s) {
      const m = s
        .trim()
        .match(
          /^(?:warm[ -]?up |cool[ -]?down )?(\d+(?:\.\d+)?)\s*(minutes?|mins?|m|seconds?|secs?|s)\s*(?:at|@)\s*(\d+)\s*(%|watts?|w)(?:\s*ftp)?(?:\s+at\s+(\d+)\s*rpm)?$/,
        );
      if (!m) throw Error("Use a duration and power for every step, e.g. 5 min at 60%.");
      const secs = Math.round(+m[1] * (m[2][0] === "m" ? 60 : 1));
      const f = +m[3] / (m[4] === "%" ? 100 : ftp);
      const cadence = m[5] ? +m[5] : undefined;
      if (cadence !== undefined && (cadence < 30 || cadence > 160)) throw Error("Use 30–160 rpm.");
      return [secs, f, f, cadence];
    }
    if (!Number.isFinite(ftp) || ftp < 40 || ftp > 600 || text.length > 1000)
      throw Error("Check the profile and session length.");
    for (let line of text.toLowerCase().split(/\s*(?:,|;|\n|\bthen\b)\s*/)) {
      line = line.trim();
      const m = line.match(/^(\d+)\s*(?:x|×|times)\s*(.+)$/);
      let n = m ? +m[1] : 1;
      if (n < 1 || n > 100) throw Error("Use 1–100 repetitions.");
      const set = (m ? m[2] : line).split(/\s+(?:with|and|\/)\s+/).map(step);
      if (blocks.length + n * set.length > 600) throw Error("Too many intervals.");
      for (let i = 0; i < n; i++) blocks.push(...set);
    }
    return compile("Your session", blocks, "Built from text · based on " + ftp + " W FTP");
  }
  return {
    describe,
    grade,
    load,
    draft,
    speed,
    metrics,
    report,
    daysAgo,
    workouts,
    routine,
    compile,
    calendar,
    effortDurations,
  };
})();
if (typeof module !== "undefined") module.exports = Engine;
