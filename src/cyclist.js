import * as T from "three";
const V = (x, y, z) => new T.Vector3(x, y, z);
const up = V(0, 1, 0);
const sphere = new T.SphereGeometry(1, 12, 9),
  tube = new T.CylinderGeometry(1, 1, 1, 9),
  tyre = new T.TorusGeometry(0.336, 0.017, 6, 36);
const paints = new Map();
function add(parent, geo, col) {
  if (!paints.has(col))
    paints.set(col, new T.MeshStandardMaterial({ color: col, roughness: 0.74, metalness: 0.04 }));
  const mesh = new T.Mesh(geo, paints.get(col));
  parent.add(mesh);
  return mesh;
}
function oval(g, p, size, c) {
  let m = add(g, sphere, c);
  m.position.copy(p);
  m.scale.set(...size);
  return m;
}
function link(m, a, b, r) {
  m.position.copy(a).lerp(b, 0.5);
  m.scale.set(r, a.distanceTo(b), r);
  m.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
  return m;
}
function bar(g, a, b, r, col) {
  return link(add(g, tube, col), a, b, r);
}
// A road bike points down local -Z. Distances in metres.
export function rider(scene, jersey) {
  const bike = new T.Group(),
    rubber = 0x15212b,
    graphite = 0x213645,
    skin = 0xc97952,
    white = 0xfff6db;
  scene.add(bike);
  const rear = V(0, 0.35, 0.43),
    front = V(0, 0.35, -0.59),
    hub = V(0, 0.295, 0),
    seat = V(0, 0.98, 0.14),
    stem = V(0, 0.845, -0.49);
  const wheels = [];
  for (const pos of [front, rear]) {
    let wheel = new T.Group();
    bike.add(wheel);
    wheel.position.copy(pos);
    add(wheel, tyre, rubber).rotation.y = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const p = V(0, Math.sin((i * Math.PI) / 6) * 0.32, Math.cos((i * Math.PI) / 6) * 0.32);
      bar(wheel, p, p.clone().negate(), 0.003, 0x829193);
    }
    wheels.push(wheel);
  }
  for (let [a, b, c] of [
    [rear, hub, graphite],
    [rear, seat, jersey],
    [seat, hub, graphite],
    [hub, stem, jersey],
    [V(0, 0.81, 0.105), stem, jersey],
    [stem, front, graphite],
  ])
    bar(bike, a, b, 0.023, c);
  oval(bike, seat, [0.098, 0.025, 0.14], rubber);
  bar(bike, V(-0.205, 0.85, -0.53), V(0.205, 0.85, -0.53), 0.017, rubber);
  oval(bike, V(0, 0.9, 0.166), [0.04, 0.023, 0.017], 0xff3e22);
  const shadow = oval(bike, V(0.05, 0.035, 0.04), [0.31, 0.009, 1.08], 0x27333c);
  shadow.material = new T.MeshBasicMaterial({
    color: 0x071820,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  });
  const hip = V(0, 1.087, 0.094),
    shoulder = V(0, 1.415, -0.34);
  oval(bike, hip, [0.176, 0.147, 0.16], rubber);
  const top = oval(bike, hip.clone().lerp(shoulder, 0.6), [0.203, 0.325, 0.144], jersey);
  top.rotation.x = -0.905;
  const stripe = oval(bike, hip.clone().lerp(shoulder, 0.46), [0.201, 0.041, 0.148], white);
  stripe.rotation.x = -0.905;
  bar(bike, shoulder, V(0, 1.52, -0.415), 0.073, skin);
  oval(bike, V(0, 1.525, -0.45), [0.108, 0.124, 0.12], skin);
  oval(bike, V(0, 1.597, -0.444), [0.129, 0.095, 0.159], white).rotation.x = -0.2;
  for (const x of [-0.055, 0, 0.055])
    oval(bike, V(x, 1.64, -0.414), [0.014, 0.045, 0.12], rubber).rotation.x = -0.2;
  const legs = [];
  for (const side of [-1, 1]) {
    let s = V(side * 0.178, 1.407, -0.33),
      elbow = V(side * 0.239, 1.161, -0.358),
      grip = V(side * 0.2, 0.888, -0.602);
    bar(bike, s, elbow, 0.054, skin);
    bar(bike, elbow, grip, 0.043, skin);
    bar(bike, s, s.clone().lerp(elbow, 0.57), 0.068, jersey);
    oval(bike, s, [0.071, 0.07, 0.074], jersey);
    oval(bike, grip, [0.045, 0.047, 0.071], rubber);
    bar(bike, V(side * 0.2, 0.85, -0.53), grip, 0.02, rubber);
    bar(bike, grip, V(side * 0.2, 0.69, -0.485), 0.018, rubber);
    const joint = V(side * 0.1, hip.y, hip.z);
    const thigh = add(bike, tube, rubber),
      shin = add(bike, tube, skin),
      sock = add(bike, tube, white),
      crank = add(bike, tube, graphite);
    const knee = oval(bike, joint, [0.061, 0.071, 0.061], skin);
    const shoe = oval(bike, hub, [0.05, 0.05, 0.132], white);
    legs.push((phase) => {
      const ankle = V(
        side * 0.105,
        0.39 + side * 0.17 * Math.cos(phase),
        0.036 + side * 0.17 * Math.sin(phase),
      );
      const pedal = V(side * 0.105, ankle.y - 0.095, ankle.z - 0.036);
      const mid = joint.clone().lerp(ankle, 0.5),
        axis = ankle.clone().sub(joint);
      // Equal-length femur and shin, knee bent towards the front wheel.
      const offset = Math.sqrt(Math.max(0, 0.45 ** 2 - axis.lengthSq() / 4));
      const k = mid.add(V(0, -axis.z, axis.y).normalize().multiplyScalar(offset));
      link(thigh, joint, k, 0.076);
      link(shin, k, ankle, 0.049);
      link(sock, ankle, ankle.clone().lerp(k, 0.38), 0.052);
      link(crank, V(side * 0.105, 0.295, 0), pedal, 0.015);
      knee.position.copy(k);
      shoe.position.copy(pedal);
      shoe.position.y += 0.045;
    });
  }
  let angle = 0,
    prev = null;
  return function move(pos, yaw, tilt, bank, d, t, rpm) {
    bike.visible = !!pos;
    if (!pos) {
      prev = null;
      return;
    }
    bike.position.copy(pos);
    bike.rotation.set(tilt, -yaw, bank, "YXZ");
    let dt = prev === null ? 0 : Math.max(0, Math.min(0.2, t - prev));
    prev = t;
    angle = (angle + (rpm * Math.PI * dt) / 30) % (2 * Math.PI);
    legs.forEach((f) => f(angle));
    wheels.forEach((w) => (w.rotation.x = -d / 0.336));
  };
}
export function environment(scene) {
  scene.add(new T.HemisphereLight(0xfff9e9, 0xa99887, 1.85));
  const sun = new T.DirectionalLight(0xfff1ca, 2.2);
  sun.position.set(8, 12, 5);
  scene.add(sun);
  const drops = new Float32Array(900 * 3);
  for (let i = 0; i < drops.length; i += 6) {
    let x = Math.random() * 24 - 12,
      y = Math.random() * 12 - 6,
      z = Math.random() * 24 - 12;
    drops.set([x, y, z, x + 0.035, y - 0.34, z], i);
  }
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.BufferAttribute(drops, 3));
  const rain = new T.LineSegments(
    geom,
    new T.LineBasicMaterial({ color: 0xd6e8ef, transparent: true, opacity: 0.42 }),
  );
  scene.add(rain);
  return (cam, options) => {
    rain.visible = options.weather === "rain";
    if (rain.visible) {
      rain.position.copy(cam.position);
      for (let i = 0; i < drops.length; i += 6) {
        let y = ((drops[i + 1] + 6 - 0.22 + 12) % 12) - 6;
        drops[i + 1] = y;
        drops[i + 4] = y - 0.34;
      }
      geom.attributes.position.needsUpdate = true;
    }
    const blue = options.light === "blue",
      fog = options.weather === "mist" || rain.visible;
    scene.fog.color.set(
      blue ? 0x667992 : fog ? 0xa5b5bf : options.light === "day" ? 0xc0dfec : 0xf8d9b9,
    );
    scene.fog.density = rain.visible ? 0.022 : fog ? 0.035 : 0.008;
    sun.intensity = blue ? 0.4 : fog ? 0.85 : 2.2;
  };
}
