const $ = (id) => document.getElementById(id),
  ctx = $("road").getContext("2d");
function scene(d, type, slope) {
  const c = ctx,
    coast = type === "Coast",
    forest = type === "Forest",
    h = 211 - slope * 2;
  function poly(color, ...pts) {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    c.fill();
  }
  function box(color, x, y, w, l) {
    c.fillStyle = color;
    c.fillRect(x, y, w, l);
  }
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, forest ? "#8ecebc" : "#ffa575");
  sky.addColorStop(1, "#ffedb2");
  box(sky, 0, 0, 840, 390);
  c.fillStyle = "#fff4c3";
  c.beginPath();
  c.arc(611, 100, 54, 0, 7);
  c.fill();
  for (let i = 0; i < 7; i++)
    box("#fff1c1", 530 + Math.sin(i * 2) * 90, 110 + i * 10, 55 + i * 11, 2 + (i % 4));
  for (let j = 0; j < 3; j++) {
    let pts = [0, 390];
    for (let x = 0; x <= 850; x += 5) {
      let t = x + d / (30 - j * 10) + j * 200;
      let y =
        h -
        102 +
        34 * j +
        Math.sin(t / 59) * 23 +
        Math.sin(t / 23) * 7 +
        Math.cos(t / 140) * 26 +
        Math.sin(t / 6) * 2;
      if (coast) y += Math.max(0, x - 360) * 0.38;
      pts.push(x, y);
    }
    poly(["#dc886b", "#a26059", "#36575a"][j], ...pts, 850, 390);
  }
  box(coast ? "#399b9e" : "#5d8970", 0, h, 840, 390);
  if (coast)
    for (let i = 0; i < 50; i++)
      box(i % 2 ? "#a6ddc9" : "#ffda91", 600 + Math.sin(i * 76) * i * 6, h + i * 2, 10 + i, 2);
  poly("#204e45", 0, h - 84, 242, h - 27, 430, h, 630, 390, 0, 390);
  poly("#91a357", 0, h + 58, 420, h - 4, 840, coast ? 330 : h + 57, 840, 390, 0, 390);
  const X = (t) => 420 + Math.sin(d / 130) * 95 * (1 - t) + Math.sin(t * 5 + d / 85) * 48 * (1 - t),
    Y = (t) => h + (390 - h) * t;
  for (let i = 0; i < 100; i++) {
    let t = i / 100,
      u = t + 0.011;
    function band(a, b, color) {
      poly(color, X(t) + a * t, Y(t), X(t) + b * t, Y(t), X(u) + b * u, Y(u), X(u) + a * u, Y(u));
    }
    band(-316, 316, "#eeb96d");
    band(-278, 278, "#34454a");
    band(-258, -252, "#fff4c8");
    band(252, 258, "#fff4c8");
  }
  for (let i = 40; i >= 0; i--) {
    let z = i * 7 + 7 - (d % 7),
      t = 5 / (z + 3);
    if (t > 1.1) continue;
    let x = X(t),
      y = Y(t),
      w = t * 6;
    poly(
      "#ffe9ae",
      x - w,
      y,
      x + w,
      y,
      X(t * 1.36) + w * 1.36,
      Y(t * 1.36),
      X(t * 1.36) - w * 1.36,
      Y(t * 1.36),
    );
    for (let side of [-1, 1]) {
      let p = x + side * 337 * t;
      if (side === 1 && coast) {
        box("#faf1cf", p, y - 90 * t, 11 * t, 90 * t);
        box("#ef763b", p, y - 76 * t, 11 * t, 19 * t);
        continue;
      }
      let a = p + side * 135 * t,
        b = t * (250 + 160 * Math.sin((i + Math.floor(d / 7)) * 75) ** 2);
      box("#143e39", a - 6 * t, y - b / 2, 12 * t, b / 2);
      for (let k = 0; k < 3; k++) {
        let r = b * (0.13 + 0.04 * k);
        poly(
          k === 0 ? "#266356" : "#103e38",
          a,
          y - b + k * b * 0.18,
          a - r,
          y - b * 0.61 + k * b * 0.2,
          a + r,
          y - b * 0.61 + k * b * 0.2,
        );
      }
    }
  }
}
const profiles = new WeakMap();
function paintProfile(values) {
  const img = document.createElement("canvas");
  img.width = 800;
  img.height = 100;
  const c = img.getContext("2d"),
    max = values.reduce((a, b) => Math.max(a, b)),
    min = values.reduce((a, b) => Math.min(a, b));
  c.clearRect(0, 0, 800, 100);
  c.beginPath();
  values.forEach((v, i) =>
    c.lineTo((800 * i) / (values.length - 1), 89 - (75 * (v - min)) / (max - min || 1)),
  );
  c.strokeStyle = "#ffc078";
  c.lineWidth = 4;
  c.stroke();
  c.lineTo(800, 100);
  c.lineTo(0, 100);
  c.fillStyle = "#ff934555";
  c.fill();
  profiles.set(values, img);
  return img;
}
function graph(values, progress) {
  const c = $("profile").getContext("2d");
  c.clearRect(0, 0, 800, 100);
  c.drawImage(profiles.get(values) || paintProfile(values), 0, 0);
  c.fillStyle = "white";
  c.fillRect(progress * 795, 0, 5, 100);
}
