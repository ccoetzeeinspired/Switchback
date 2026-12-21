// The race affects virtual speed only. No trainer or device interface lives here.
const Race = (() => {
  const physics = typeof module !== "undefined" ? require("./engine.js") : Engine;
  const cap = (x, a, b) => Math.max(a, Math.min(b, x));
  const roster = [
    ["Luca", "Sprinter", 83, 0xfac846],
    ["Thandi", "Climber", 55, 0xe03e7f],
    ["Nico", "Rouleur", 74, 0x26c9be],
    ["Ari", "Attacker", 67, 0x9854dd],
    ["Mia", "Climber", 58, 0x84cf42],
    ["Iman", "Sprinter", 78, 0x4087fb],
    ["Kai", "Attacker", 70, 0xfe905a],
    ["Zoe", "Rouleur", 64, 0xf9ead4],
  ];
  const levels = { social: 0.53, club: 0.68, race: 0.86, elite: 1.03 };
  function start(a, r, level) {
    if (!levels[level]) return null;
    const field = roster.map(([name, role, weight, color], i) => {
      const watts = cap(
        r.ftp * levels[level] * (0.52 + (0.48 * weight) / r.weight) * (1.035 - 0.01 * i),
        40,
        620,
      );
      return {
        name,
        role,
        color,
        id: i,
        watts,
        capacity: watts * 62,
        reserve: watts * 62,
        d: 0,
        v: 0,
        w: 0,
        work: 0,
        action: "Rolling",
        finish: null,
        lane: i % 2 ? -0.43 : -2.73,
        profile: {
          weight,
          bike: 8,
          height: 155 + weight * 0.31,
          position: "Hoods",
          headwind: r.headwind,
        },
      };
    });
    return {
      field,
      level,
      route: a,
      clock: 0,
      draftTime: 0,
      peakDraft: 0,
      splits: [],
      next: Math.min(1000, a.len / 4),
    };
  }
  function slip(gap, lateral) {
    // The adjacent lane still offers a little shelter.
    return physics.draft(gap) * Math.exp(-0.42 * lateral * lateral);
  }
  function step(state, dt, d) {
    const { field, route: a } = state;
    const others = [...field, { d, lane: -1.58, finish: null }];
    const t = state.clock;
    let benefit = 0;
    for (const b of field) {
      if (b.finish !== null) continue;
      benefit = Math.max(benefit, slip(b.d - d, b.lane + 1.58));
      let gap = Infinity,
        cover = 0,
        closing = false;
      for (const p of others) {
        if (b === p || p.finish !== null) continue;
        const delta = p.d - b.d;
        if (delta > 0) {
          gap = Math.min(gap, delta);
          cover = Math.max(cover, slip(delta, p.lane - b.lane));
          if (delta < 3 && Math.abs(b.lane - p.lane) < 0.7) closing = true;
        }
      }
      const g = physics.grade(a, b.d),
        left = a.len - b.d,
        energy = b.reserve / b.capacity;
      const hill = g > 2,
        burst = left < Math.min(225, a.len * 0.18);
      const attack = (t + 37 * b.id) % 163 < 13 && t > 28 && left > 320 && b.role === "Attacker";
      let intensity = 1 + 0.033 * Math.sin(0.13 * t + b.id * 3) + 0.022 * Math.sin(0.035 * t + 2 * b.id);
      b.action = "Tempo";
      if (g < -4.5 && b.v > 11) {
        intensity = 0.24;
        b.action = "Tuck";
      } else if (burst && energy > 0.04) {
        intensity += b.role === "Sprinter" ? 0.83 : 0.51;
        b.action = "Sprint";
      } else if (attack && energy > 0.28) {
        intensity += 0.45;
        b.action = "Attack";
      } else if (hill) {
        intensity += b.role === "Climber" ? 0.26 : 0.085;
        b.action = "Climbing";
      } else if (gap < 10 && gap > 4) {
        intensity += 0.075;
        b.action = "Chasing";
      } else if (cover > 0.075) {
        intensity -= 0.06;
        b.action = "Drafting";
      } else if (b.role === "Rouleur") intensity += 0.025;
      if (closing && !burst) intensity -= 0.09;
      intensity *= 0.88 + 0.12 * energy;
      b.w = Math.max(
        0,
        Math.round(Math.min(b.watts * intensity, b.watts + b.reserve / Math.max(0.001, dt))),
      );
      b.reserve = cap(b.reserve + (b.watts - b.w) * dt * (b.w > b.watts ? 1 : 0.38), 0, b.capacity);
      b.cover = cover;
      b.v = physics.speed(b.v, b.w, g, dt, b.profile, cover);
    }
    // Resolve motion together. Start in two files, then open a passing lane.
    for (const b of field) {
      if (b.finish !== null) continue;
      const old = b.d;
      b.d += b.v * dt;
      const block = field.find(
        (p) =>
          p !== b &&
          p.finish === null &&
          Math.abs(p.lane - b.lane) < 0.65 &&
          (p.d > b.d || (p.d === b.d && p.id < b.id)) &&
          p.d - b.d < 2,
      );
      if (block) {
        const alternate = b.lane < -1.55 ? -0.43 : -2.73;
        if (
          !field.some((p) => p !== b && Math.abs(p.lane - alternate) < 0.67 && Math.abs(p.d - b.d) < 2.4)
        )
          b.lane = alternate;
      }
      b.work += b.w * dt;
      if (b.d >= a.len) {
        b.finish = t + (a.len - old) / Math.max(0.001, b.v);
        b.d = a.len;
      }
    }
    state.clock += dt;
    if (benefit > 0.01) state.draftTime += dt;
    state.peakDraft = Math.max(state.peakDraft, benefit);
    return benefit;
  }
  function rank(s, d) {
    return 1 + s.field.filter((b) => b.finish !== null || b.d > d).length;
  }
  function split(s, d) {
    if (d + 1e-6 < s.next) return;
    s.splits.push({ m: Math.round(s.next), time: s.clock, place: rank(s, d) });
    s.next += Math.min(1000, s.route.len / 4);
  }
  function results(s, d) {
    if (!s) return null;
    const done = d >= s.route.len - 0.5;
    return {
      level: s.level,
      place: rank(s, d),
      done,
      draftTime: s.draftTime,
      splits: s.splits.slice(),
      standings: [...s.field]
        .sort((a, b) => b.d - a.d || (a.finish ?? Infinity) - (b.finish ?? Infinity))
        .map((b) => ({
          name: b.name,
          role: b.role,
          m: Math.round(b.d),
          finish: b.finish,
          avg: Math.round(b.work / Math.max(1, b.finish ?? s.clock)),
        })),
    };
  }
  function visible(s, d, lead = 0) {
    if (!s) return [];
    // Keep a bike length of visual separation even when virtual wheels overlap.
    const last = new Map(),
      peers = [];
    for (const b of [...s.field].sort((a, b) => b.d - a.d || a.id - b.id)) {
      if (b.finish !== null || b.d - d > 130) continue;
      const place = Math.min(b.d + b.v * lead, (last.get(b.lane) ?? Infinity) - 2.5);
      last.set(b.lane, place);
      if (place >= d - 5 && place >= 0 && place < s.route.len)
        peers.push({
          id: b.id,
          color: b.color,
          d: place,
          lane: b.lane,
          rpm: b.action === "Tuck" ? 0 : cap((b.w / b.watts) * 83, 55, 118),
          speed: b.v,
        });
    }
    return peers;
  }
  return { start, step, rank, split, results, visible, levels, roster };
})();
if (typeof module !== "undefined") module.exports = Race;
