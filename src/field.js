import * as T from "three";
import { rider } from "./cyclist.js";

// Pose articulated riders off-scene, then batch matching bike/body geometry across the field.
export class Field {
  constructor(scene) {
    this.scene = scene;
    this.models = new Map();
    this.groups = new Map();
  }
  draw(peers, sample, bank, slope, t) {
    for (const { mesh } of this.groups.values()) mesh.count = 0;
    for (const [id, model] of this.models) {
      if (!peers.some((p) => p.id === id)) model.pose = null;
    }
    for (const p of peers) {
      if (!this.models.has(p.id)) {
        const root = new T.Group();
        this.models.set(p.id, { root, move: rider(root, p.color) });
      }
      const model = this.models.get(p.id);
      const { root, move, pose } = model;
      // Spacing constraints can reassign a whole bike length on an overtake.
      // Follow each rider by id and ease only the correction, not their travel.
      let d = p.d, lane = p.lane;
      const dt = pose ? t - pose.t : -1;
      if (dt >= 0 && dt < 0.4) {
        const predicted = pose.d + (pose.speed + p.speed) * 0.5 * dt;
        const error = (p.d - predicted) * (1 - Math.exp(-5 * dt));
        d = Math.max(pose.d, predicted + T.MathUtils.clamp(error, -2 * dt, 2 * dt));
        lane = pose.lane + T.MathUtils.clamp(p.lane - pose.lane, -1.7 * dt, 1.7 * dt);
      }
      model.pose = { d, lane, t, speed: p.speed };
      const at = sample(d, lane);
      move(at.pos, at.a, at.tilt, bank(at), d, t, p.rpm, slope(d), p.speed);
      root.updateMatrixWorld(true);
      root.traverse((part) => {
        if (!part.isMesh) return;
        const key = part.material.transparent ? "shade" : part.geometry;
        if (!this.groups.has(key)) {
          const shadow = key === "shade";
          const mesh = new T.InstancedMesh(
            part.geometry,
            shadow ? part.material : new T.MeshStandardMaterial({ roughness: 0.8 }),
            512,
          );
          mesh.count = 0;
          mesh.frustumCulled = false;
          mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
          this.groups.set(key, { mesh, shadow });
          this.scene.add(mesh);
        }
        const { mesh, shadow } = this.groups.get(key);
        mesh.setMatrixAt(mesh.count, part.matrixWorld);
        if (!shadow) mesh.setColorAt(mesh.count, part.material.color);
        mesh.count++;
      });
    }
    for (const { mesh } of this.groups.values()) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }
}

function placard(group, w, h, x, y) {
  const el = document.createElement("canvas");
  el.width = 768;
  el.height = 128;
  const ctx = el.getContext("2d"),
    map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const face = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
  );
  face.position.set(x, y, 0.11);
  group.add(face);
  let label;
  return (text) => {
    if (text === label) return;
    label = text;
    ctx.fillStyle = "#0c3736";
    ctx.fillRect(0, 0, 768, 128);
    ctx.fillStyle = "#ff713e";
    ctx.fillRect(0, 114, 768, 14);
    ctx.fillStyle = "#fff6db";
    ctx.textAlign = "center";
    ctx.font = "bold 78px Arial";
    ctx.fillText(text, 384, 86, 710);
    map.needsUpdate = true;
  };
}
export function gates(scene) {
  const arch = new T.Group(),
    marker = new T.Group();
  scene.add(arch, marker);
  const paint = new T.MeshBasicMaterial({ color: 0x123b39 }),
    orange = new T.MeshBasicMaterial({ color: 0xff7937 });
  function box(parent, x, y, w, h, mat) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, 0.21), mat);
    m.position.set(x, y, 0);
    parent.add(m);
  }
  for (const s of [-1, 1]) {
    box(arch, s * 3.94, 2.35, 0.3, 5, paint);
    box(arch, s * 3.94, 1.7, 0.32, 2.65, orange);
  }
  box(arch, 0, 4.5, 8.2, 1.35, paint);
  placard(arch, 8.2, 1.35, 0, 4.5)("FINISH  /  SWITCHBACK");
  box(marker, -4.65, 1, 0.085, 2.5, paint);
  const sign = placard(marker, 2.45, 0.64, -4.65, 2.3);
  return (a, d, sample, active) => {
    const next = Math.ceil((d - 3) / 1000) * 1000;
    arch.visible = !!active && a.len - d < 175;
    marker.visible = !!active && next > 0 && next < a.len - 100 && next - d < 115;
    for (const obj of [arch, marker])
      if (obj.visible) {
        const point = sample(obj === arch ? a.len : next, 0);
        obj.position.copy(point.pos);
        obj.rotation.y = -point.a;
      }
    if (marker.visible) sign(next / 1000 + " KM");
  };
}
