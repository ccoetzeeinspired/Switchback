import * as T from "three";
import { rider, environment } from "./cyclist.js";
const { sin, cos, PI, max, min, floor } = Math;
const random = (i) => {
  let v = sin(i * 471.813 + 48) * 21341;
  return v - floor(v);
};
const color = (c) => new T.Color(c);
const buffer = (pts, cols) => {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
  return g;
};
// Build a continuous road centreline in metres. GPS bearings drive turns,
// with curvature limited so noisy traces cannot flip the camera.
function path(a) {
  const p = [],
    ds = 3,
    n = Math.ceil(a.len / ds),
    gps = a.coords;
  let x = 0,
    z = 0,
    angle = 0,
    prev = 0;
  for (let i = 0; i <= n + 140; i++) {
    const s = i * ds,
      j = min(1, s / a.len) * (a.heights.length - 1),
      k = floor(j);
    let y = a.heights[k] + ((a.heights[k + 1] ?? a.heights[k]) - a.heights[k]) * (j - k);
    if (a.blocks) y = 0;
    if (gps) {
      const left = gps[max(0, k - 1)],
        right = gps[min(gps.length - 1, k + 1)];
      const b = Math.atan2((right[1] - left[1]) * cos((left[0] * PI) / 180), right[0] - left[0]);
      if (!i) prev = b;
      const delta = Math.atan2(sin(b - prev), cos(b - prev));
      angle += max(-0.052, min(0.052, delta * 0.16));
      prev += delta * 0.16;
    } else angle = 0.4 * sin(s / 83) + 0.29 * sin(s / 42) + 0.09 * sin(s / 25);
    p.push({ x, y, z, a: angle });
    x += sin(angle) * ds;
    z -= cos(angle) * ds;
  }
  // Open the downhill side of steep cuts, using a broad elevation trend.
  for (let i = 0; i < p.length; i++) {
    const l = p[max(0, i - 18)],
      r = p[min(p.length - 1, i + 18)];
    p[i].relief = T.MathUtils.smoothstep(Math.abs(r.y - l.y), 2, 10);
  }
  return p;
}
function panorama(theme, options) {
  const el = document.createElement("canvas");
  el.width = 2048;
  el.height = 1024;
  const c = el.getContext("2d"),
    dawn = theme === "Coast",
    g = c.createLinearGradient(0, 0, 0, 644);
  g.addColorStop(0, "#417ead");
  g.addColorStop(0.5, dawn ? "#ffb381" : "#9ad5e5");
  g.addColorStop(0.85, dawn ? "#ffe2a5" : "#fff1cf");
  g.addColorStop(1, "#cedad1");
  c.fillStyle = g;
  c.fillRect(0, 0, 2048, 1024);
  let glow = c.createRadialGradient(1360, 360, 46, 1360, 360, 280);
  glow.addColorStop(0, "#fffbc4");
  glow.addColorStop(0.03, "#fff3b49f");
  glow.addColorStop(1, "#ffffaa00");
  c.fillStyle = glow;
  c.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 60; i++) {
    const x = random(i + 184) * 2048,
      y = 125 + random(i * 4) * 262;
    c.fillStyle = "rgba(255,248,209,.22)";
    c.beginPath();
    c.ellipse(x, y, random(i) * 122 + 16, random(i + 1) * 7 + 1, 0, 0, 7);
    c.fill();
  }
  for (let j = 0; j < 3; j++) {
    c.fillStyle = ["#a79a94", "#7b888e", "#607e80"][j];
    c.beginPath();
    c.moveTo(0, 1024);
    for (let x = 0; x < 2050; x += 2) {
      let y = 400 + j * 65 + 83 * sin(x / 170 + j) + 32 * sin(x / 57) + 9 * sin(x / 11) + random(x) * 8;
      if (dawn) y += max(0, (x - 800) * 0.28);
      c.lineTo(x, y);
    }
    c.lineTo(2048, 1024);
    c.fill();
  }
  c.fillStyle = dawn ? "#448f9f" : "#698984";
  c.fillRect(0, 566, 2048, 458);
  for (let i = 0; i < 580; i++) {
    c.fillStyle = i % 3 ? "#fdf4b635" : "#1e718633";
    c.fillRect(2048 * random(i), 568 + random(i + 3) * 320, random(i + 8) * 112, 2);
  }
  if (options.light === "blue") {
    c.fillStyle = "#193663a8";
    c.fillRect(0, 0, 2048, 1024);
    for (let i = 0; i < 180; i++) {
      c.fillStyle = "rgba(255,246,208,.67)";
      c.fillRect(random(i + 174) * 2048, random(i + 310) * 320, 2.5, 2.5);
    }
  } else if (options.light === "day") {
    c.fillStyle = "#a5e7f85c";
    c.fillRect(0, 0, 2048, 1024);
  }
  if (options.weather !== "clear") {
    c.fillStyle = options.weather === "mist" ? "#abbcc8de" : "#607a8bb5";
    c.fillRect(0, 0, 2048, 1024);
  }
  let t = new T.CanvasTexture(el);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
class World {
  constructor(el) {
    this.renderer = new T.WebGLRenderer({
      canvas: el,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.cam = new T.PerspectiveCamera(56, 2, 0.09, 320);
    this.scene = new T.Scene();
    this.scene.fog = new T.FogExp2(0xf8d9b9, 0.008);
    this.mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
    this.mesh = new T.Mesh(new T.BufferGeometry(), this.mat);
    this.scene.add(this.mesh);
    this.weather = environment(this.scene);
    this.leader = rider(this.scene, 0x11bcaa);
    this.player = rider(this.scene, 0xff4f13);
    el.addEventListener("webglcontextlost", () => {
      this.failed = true;
    });
  }
  rebuild(index) {
    const points = [],
      colors = [],
      coast = this.a.type === "Coast",
      forest = this.a.type === "Forest",
      p = this.path;
    function tri(a, b, c, col) {
      points.push(...a, ...b, ...c);
      for (let i = 0; i < 3; i++) colors.push(col.r, col.g, col.b);
    }
    function quad(a, b, c, d, col) {
      tri(a, b, c, col);
      tri(a, c, d, col);
    }
    const asphalt = color("#424751"),
      line = color("#fff8dc"),
      gold = color("#ffd580");
    for (let i = index - 8; i < min(p.length - 1, index + 102); i++) {
      const roadPoint = (j) =>
        j >= 0
          ? p[j]
          : {
              ...p[0],
              x: p[0].x + (p[1].x - p[0].x) * j,
              y: p[0].y + (p[1].y - p[0].y) * j,
              z: p[0].z + (p[1].z - p[0].z) * j,
            };
      const here = roadPoint(i),
        next = roadPoint(i + 1);
      const at = (q, r, h = 0, f = 0) => [
        q.x + r * cos(q.a) + f * sin(q.a),
        q.y + h,
        q.z + r * sin(q.a) - f * cos(q.a),
      ];
      const strip = (r, s, h, k, col) =>
        quad(at(here, r, h), at(next, r, h), at(next, s, k), at(here, s, k), col);
      strip(-4, 4, 0, 0, asphalt.clone().multiplyScalar(0.97 + 0.05 * random(i)));
      for (let lane of [-2.35, -0.95, 1.15, 2.5])
        strip(lane, lane + 0.28, 0.007, 0.007, asphalt.clone().multiplyScalar(0.92 + random(i) * 0.06));
      if (i % 3 === 0) strip(-0.066, 0.066, 0.018, 0.018, line);
      for (const side of [-1, 1]) {
        const km = (this.a.startKm || 0) + (this.a.reverse ? this.a.len - i * 3 : i * 3) / 1000;
        const waterSide = this.a.cape
          ? km < 23 || (km > 47 && km < 55) || (km > 69 && km < 77) || (km > 86 && km < 94)
            ? 0
            : -1
          : 1;
        let sea = coast && side === waterSide * (this.a.reverse ? -1 : 1);
        strip(side * 3.48, side * 3.59, 0.015, 0.015, gold);
        strip(side * 4, side * 4.55, -0.01, -0.03, color("#c3ad86"));
        const ground = color(forest ? "#698849" : "#a6a258").multiplyScalar(0.9 + 0.08 * sin(i * 0.7));
        strip(side * 4.55, side * 6, -0.03, -0.15, ground);
        const relief = (j) => p[max(0, j)].relief;
        const height = (j) =>
          sea
            ? -19 - 12 * relief(j)
            : 1 +
              5 * sin(j / 17) +
              6 * random(floor(j / 6)) +
              (side === -1 && (!coast || !waterSide) ? -19 : 7) * relief(j);
        const ridge = (j) =>
          28 + 18 * sin(j / 11) + (side === -1 && (!coast || !waterSide) ? -53 : 11) * relief(j);
        quad(
          at(here, side * 6, -0.15),
          at(next, side * 6, -0.15),
          at(next, side * 28, height(i + 1)),
          at(here, side * 28, height(i)),
          ground,
        );
        if (!sea)
          quad(
            at(here, side * 28, height(i)),
            at(next, side * 28, height(i + 1)),
            at(next, side * 90, ridge(i + 1)),
            at(here, side * 90, ridge(i)),
            color(forest ? "#376856" : "#82746a"),
          );
        const openCut = side === -1 && (!coast || !waterSide) && relief(i) > 0.42;
        if (sea || openCut) {
          strip(side * 4.58, side * 4.58, 0.58, 0.76, color("#dbd3b5"));
          strip(side * 4.58, side * 4.68, 0.76, 0.76, line);
          quad(
            at(here, side * 4.62, -0.1),
            at(here, side * 4.62, 0.68),
            at(here, side * 4.62, 0.68, 0.12),
            at(here, side * 4.62, -0.1, 0.12),
            color("#59605c"),
          );
          if (i % 3 === 0)
            quad(
              at(here, side * 4.5, 0.61),
              at(here, side * 4.5, 0.76),
              at(here, side * 4.66, 0.76),
              at(here, side * 4.66, 0.61),
              color("#fa7541"),
            );
          continue;
        }
        const seed = i * side;
        // Low-poly stone and pine silhouettes with sunlit and shaded facets.
        function cone(r, h, radius, tall, paint) {
          let last;
          for (let j = 0; j <= 7; j++) {
            let theta = (j * PI * 2) / 7,
              edge = at(here, r + radius * cos(theta), h, radius * sin(theta));
            if (last)
              tri(
                last,
                edge,
                at(here, r, h + tall),
                color(paint).multiplyScalar(0.67 + 0.33 * cos(theta - 0.5)),
              );
            last = edge;
          }
        }
        if (i % 11 === 0) {
          const r = 4.24 * side;
          quad(at(here, r, 0), at(here, r, 0.96), at(here, r + 0.14, 0.96), at(here, r + 0.14, 0), line);
          quad(
            at(here, r, 0.68, -0.01),
            at(here, r, 0.85, -0.01),
            at(here, r + 0.14, 0.85, -0.01),
            at(here, r + 0.14, 0.68, -0.01),
            color("#e26a24"),
          );
        }
        if (random(seed + 0.1) < (forest ? 0.77 : 0.32)) {
          const r = side * (6.8 + random(seed + 6) * 8),
            size = 3 + random(seed + 1) * 8;
          cone(r, -6, 0.42, size + 6, "#553b2a");
          for (let j = 0; j < 3; j++)
            cone(
              r,
              size * (j * 0.2 + 0.06),
              size * (0.25 - j * 0.046),
              size * 0.57,
              ["#224d42", "#2d6451", "#457557"][j],
            );
          if (side === 1 || forest)
            tri(
              at(here, side * 4, 0.027),
              at(here, side * 4, 0.027, 1.8),
              at(here, side * 0.4, 0.027, 2.4),
              color("#383f49"),
            );
        } else cone(side * (6 + random(seed) * 3), -0.6, 1.3, 1.4 + random(seed) * 1.7, "#b29b86");
        for (let j = 0; j < 7; j++) {
          const r = side * (4.7 + 1.9 * random(seed + j)),
            f = random(seed - j) * 3;
          tri(
            at(here, r, -0.12, f),
            at(here, r + 0.17, -0.12, f),
            at(here, r + 0.12, 0.1 + random(seed + j) * 0.42, f - 0.1),
            j % 3 ? ground : gold,
          );
        }
      }
    }
    this.mesh.geometry.dispose();
    this.mesh.geometry = buffer(points, colors);
    this.index = index;
  }
  draw(a, d, options = { light: "gold", weather: "clear" }) {
    if (this.failed) throw Error("WebGL lost");
    if (a !== this.a) {
      this.a = a;
      this.path = path(a);
      this.index = -100;
    }
    const sky = a.type + options.light + options.weather;
    if (this.sky !== sky) {
      this.sky = sky;
      this.scene.background?.dispose();
      this.scene.background = panorama(a.type, options);
    }
    const el = this.renderer.domElement,
      w = el.clientWidth,
      h = el.clientHeight;
    if (!w || !h) return;
    const scale = min(1.65, window.devicePixelRatio, 1440 / w);
    if (el.width !== floor(w * scale) || el.height !== floor(h * scale))
      this.renderer.setSize(floor(w * scale), floor(h * scale), false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
    let i = floor(d / 3);
    if (i < this.index || i >= this.index + 18) this.rebuild(i);
    const sample = (meters, lane = -1.58) => {
      const index = max(0, min(this.path.length - 2, floor(meters / 3)));
      const l = this.path[index],
        r = this.path[index + 1],
        part = meters / 3 - index;
      const a = l.a + (r.a - l.a) * part;
      let pos = new T.Vector3(
        l.x + (r.x - l.x) * part + cos(a) * lane,
        l.y + (r.y - l.y) * part,
        l.z + (r.z - l.z) * part + sin(a) * lane,
      );
      return { pos, a, tilt: Math.atan2(r.y - l.y, 3), turn: (r.a - l.a) / 3 };
    };
    const live = options.live,
      chase = live && options.camera !== "eyes",
      high = options.camera === "high";
    const position = sample(d),
      back = chase ? (high ? 7.8 : 4.45) : 0,
      camera = sample(d - back);
    // Keep the rider framed and let the road climb through the view.
    // Smooth over 24 m to avoid pitching on every GPX sample.
    const slopeAt = (x) => (100 * (sample(x + 14).pos.y - sample(x - 14).pos.y)) / 28;
    const grade = slopeAt(d),
      response = T.MathUtils.clamp(grade / 100, -0.2, 0.2) * 0.22;
    this.cam.position.copy(camera.pos);
    this.cam.position.y = position.pos.y + (chase ? (high ? 4.15 : 2.04) : 1.53) - back * response;
    const look = sample(d + (chase ? 6 : 14)).pos;
    const reach = Math.hypot(look.x - camera.pos.x, look.z - camera.pos.z);
    const pitch = (chase ? (high ? -0.31 : -0.16) : -0.081) + response;
    look.y = this.cam.position.y + pitch * reach;
    this.cam.lookAt(look);
    // Align the distant skyline with the world horizon, including high chase.
    this.scene.background.offset.y = (pitch + 0.08) * 0.86;

    const bank = (p) => max(-0.32, min(0.32, (-p.turn * options.speed ** 2) / 9.81));
    this.player(
      chase && position.pos,
      position.a,
      position.tilt,
      bank(position),
      d,
      options.seconds,
      options.rpm,
      grade,
      options.speed,
    );
    const gap = options.gap || 0,
      peer = sample(d + gap, -0.42 + 0.36 * max(0, 1 - Math.abs(gap) / 3));
    this.leader(
      options.partner && gap > -2 && gap < 140 && d + gap < a.len && peer.pos,
      peer.a,
      peer.tilt,
      bank(peer),
      d + gap,
      options.seconds,
      options.paceRPM,
      slopeAt(d + gap),
      (options.paceRPM || 0) / 11,
    );
    this.weather(this.cam, options);
    this.renderer.render(this.scene, this.cam);
  }
}
window.SwitchWorld = World;
