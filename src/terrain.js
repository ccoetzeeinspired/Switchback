import * as T from "three";

const limit = (v, a, b) => Math.max(a, Math.min(b, v));
const shades = [
  [153, 159, 93],
  [65, 110, 80],
  [204, 185, 153],
  [185, 164, 119],
  [32, 122, 151],
  [157, 174, 101],
  [241, 241, 230],
  [91, 143, 124],
];

export class Region {
  constructor(pack) {
    const { format, name, bounds, cols, rows, grid } = pack || {};
    if (
      format !== "switchback-terrain-1" ||
      !Array.isArray(bounds) ||
      bounds.length !== 4 ||
      !bounds.every(Number.isFinite) ||
      ![cols, rows].every((n) => Number.isInteger(n) && n >= 2 && n <= 1600) ||
      cols * rows > 1100000 ||
      typeof grid !== "string" ||
      grid.length > 3000000 ||
      typeof name !== "string"
    )
      throw Error("Invalid terrain pack.");
    const [w, s, e, n] = bounds;
    if (w < -180 || e > 180 || s < -80 || n > 80 || e <= w || n <= s || e - w > 2 || n - s > 2)
      throw Error("Invalid map bounds.");
    const bytes = atob(grid);
    if (bytes.length !== cols * rows * 2) throw Error("Truncated terrain pack.");
    const data = new Uint16Array(cols * rows);
    for (let i = 0; i < data.length; i++)
      data[i] = bytes.charCodeAt(2 * i) + bytes.charCodeAt(2 * i + 1) * 256;
    Object.assign(this, {
      name: name.slice(0, 52),
      cols,
      rows,
      data,
      w,
      s,
      e,
      n,
      dx: 111320 * Math.cos(((n + s) * Math.PI) / 360),
      dz: 111120,
    });
    this.width = (e - w) * this.dx;
    this.height = (n - s) * this.dz;
  }
  contains([lat, lon]) {
    return lat >= this.s && lat <= this.n && lon >= this.w && lon <= this.e;
  }
  project([lat, lon]) {
    return [(lon - this.w) * this.dx, (this.n - lat) * this.dz];
  }
  cell(x, z) {
    return this.data[
      limit(Math.floor((z / this.height) * this.rows), 0, this.rows - 1) * this.cols +
        limit(Math.floor((x / this.width) * this.cols), 0, this.cols - 1)
    ];
  }
  heightAt(x, z) {
    const u = limit((x / this.width) * this.cols - 0.5, 0, this.cols - 1),
      v = limit((z / this.height) * this.rows - 0.5, 0, this.rows - 1);
    const i = Math.floor(u),
      j = Math.floor(v),
      x2 = Math.min(i + 1, this.cols - 1),
      z2 = Math.min(j + 1, this.rows - 1);
    const h = (x, y) => (this.data[y * this.cols + x] & 8191) - 512;
    return T.MathUtils.lerp(
      T.MathUtils.lerp(h(i, j), h(x2, j), u - i),
      T.MathUtils.lerp(h(i, z2), h(x2, z2), u - i),
      v - j,
    );
  }
  coordinate(a, d) {
    const t = limit(d / a.len, 0, 1) * (a.coords.length - 1),
      i = Math.min(a.coords.length - 2, Math.floor(t));
    const l = a.coords[i],
      r = a.coords[i + 1];
    return this.project([T.MathUtils.lerp(l[0], r[0], t - i), T.MathUtils.lerp(l[1], r[1], t - i)]);
  }
  relief() {
    if (this.canvas) return this.canvas;
    const el = document.createElement("canvas");
    el.width = this.cols;
    el.height = this.rows;
    const c = el.getContext("2d"),
      image = c.createImageData(this.cols, this.rows);
    const data = this.data,
      k = this.cols,
      h = (i) => (data[i] & 8191) - 512;
    for (let i = 0; i < data.length; i++) {
      const kind = data[i] >> 13,
        alt = h(i),
        p = shades[kind];
      const slope = i > k && i < data.length - k ? (h(i + 1) - h(i - 1) + h(i + k) - h(i - k)) / 145 : 0;
      let shade = limit(0.95 + slope, 0.47, 1.32),
        rock = kind === 4 ? 0 : limit((alt - 190) / 500, 0, 0.87);
      const shore =
        kind === 4 && [i + 2, i - 2, i + 2 * k, i - 2 * k].some((j) => data[j] && data[j] >> 13 !== 4);
      for (let ch = 0; ch < 3; ch++)
        image.data[i * 4 + ch] =
          kind === 4
            ? p[ch] + (shore ? 37 : 0)
            : shade * (p[ch] * (1 - rock) + [166, 148, 125][ch] * rock);
      image.data[i * 4 + 3] = 255;
    }
    c.putImageData(image, 0, 0);
    this.canvas = el;
    return el;
  }
}

const regions = [];
if (window.capeTerrain) {
  regions.push(new Region(window.capeTerrain));
  delete window.capeTerrain;
}
const matches = new WeakMap();
export function regionFor(a) {
  if (!a?.coords?.length || a.coords.length < 2) return null;
  let cached = matches.get(a);
  if (cached?.current === regions[0]) return cached.region;
  const region = regions.find((r) => a.coords.every((p) => r.contains(p))) || null;
  matches.set(a, { region, current: regions[0] });
  return region;
}
window.Atlas = {
  regionFor,
  regions,
  Region,
  install(pack) {
    const r = new Region(pack);
    if (regions.length > 1) regions.shift();
    regions.unshift(r);
    return r;
  },
  reset() {
    if (regions.length > 1) regions.shift();
  },
};

export function roadside(reg, a, d, angle) {
  const [x, z] = reg.coordinate(a, d),
    base = reg.heightAt(x, z);
  return [-1, 1].map((side) => {
    const u = Math.cos(angle) * side,
      v = Math.sin(angle) * side;
    const probe = (m) => reg.cell(x + u * m, z + v * m) >> 13;
    const rise = (m) => reg.heightAt(x + u * m, z + v * m) - base;
    const types = [probe(35), probe(75), probe(130), probe(200)];
    const sea = types.slice(0, 3).includes(4);
    return {
      sea,
      urban: !sea && types.includes(2),
      woods: types.includes(1),
      bank: limit(rise(45) * 0.58, -17, 21),
    };
  });
}

// Draw the georeferenced backdrop separately so the near road keeps millimetre depth precision.
export class Landscape {
  constructor(region) {
    this.region = region;
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(56, 1, 83, 110000);
    this.scene.fog = new T.FogExp2(0xffe4c9, 0.000097);
    const r = region,
      cols = Math.ceil(r.cols / 4),
      rows = Math.ceil(r.rows / 4);
    const geo = new T.PlaneGeometry(r.width, r.height, cols, rows);
    geo.rotateX(-Math.PI / 2);
    geo.translate(r.width / 2, 0, r.height / 2);
    const positions = geo.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i),
        z = positions.getZ(i);
      positions.setY(i, r.cell(x, z) >> 13 === 4 ? -1 : r.heightAt(x, z));
    }
    const texture = new T.CanvasTexture(r.relief());
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    this.land = new T.Mesh(geo, new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide }));
    // A coarse DEM triangle can span an entire switchback. Keep its edge below the
    // near road mesh and restore the survey elevation smoothly in the distance.
    this.fade = { value: 1 };
    this.land.material.onBeforeCompile = (shader) => {
      shader.uniforms.horizon = this.fade;
      shader.vertexShader =
        "uniform float horizon;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
      #include <begin_vertex>
      float weight=horizon*(1.0-smoothstep(95.0,430.0,distance(position.xz,cameraPosition.xz)));
      transformed.y=mix(transformed.y,min(cameraPosition.y-15.,transformed.y),weight);
    `,
        );
    };
    this.scene.add(this.land);
    const plane = new T.PlaneGeometry(180000, 180000);
    plane.rotateX(-Math.PI / 2);
    this.sea = new T.Mesh(plane, new T.MeshBasicMaterial({ color: 0x207a97 }));
    this.sea.position.set(r.width / 2, -4, r.height / 2);
    this.scene.add(this.sea);
    this.cursor = new T.Mesh(
      new T.SphereGeometry(1, 16, 12),
      new T.MeshBasicMaterial({ color: 0xffffc6, depthTest: false, fog: false }),
    );
    this.cursor.renderOrder = 3;
    this.scene.add(this.cursor);
  }
  dispose() {
    for (const item of this.scene.children) {
      item.geometry.dispose();
      item.material.map?.dispose();
      item.material.dispose();
    }
  }
  routeLine(a, radius) {
    if (a === this.course && radius === this.lineScale) return;
    this.lineScale = radius;
    this.course = a;
    if (this.line) {
      this.scene.remove(this.line);
      this.line.geometry.dispose();
      this.line.material.dispose();
    }
    const points = [],
      r = this.region;
    for (const coord of a.coords) {
      const [x, z] = r.project(coord);
      points.push(new T.Vector3(x, r.heightAt(x, z) + 15, z));
    }
    const shape = new T.CatmullRomCurve3(points, false, "catmullrom");
    const geo = new T.TubeGeometry(
      shape,
      limit(points.length, 100, 3400),
      limit(radius * 0.006, 3, 220),
      4,
      false,
    );
    this.line = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({ color: 0xff531b, depthTest: false, fog: false }),
    );
    this.line.renderOrder = 2;
    this.scene.add(this.line);
  }
  draw(renderer, roadCam, bg, a, d, options, roadHeight) {
    const c = this.camera,
      r = this.region,
      [x, z] = r.coordinate(a, d);
    const fly = options.flight;
    this.fade.value = fly ? 0 : 1;
    const alt = r.heightAt(x, z);
    this.cursor.visible = !!fly;
    if (fly) this.routeLine(a, fly.radius);
    if (this.line) this.line.visible = !!fly;
    c.aspect = roadCam.aspect;
    c.fov = roadCam.fov;
    if (fly) {
      const radius = fly.radius;
      c.near = Math.max(10, radius * 0.018);
      c.position.set(
        x + Math.sin(fly.yaw) * radius,
        alt + radius * 0.86 + 210,
        z + Math.cos(fly.yaw) * radius,
      );
      c.lookAt(x, alt, z);
      this.cursor.position.set(x, alt + 32, z);
      this.cursor.scale.setScalar(radius * 0.032 + 12);
      this.line.material.color.setHex(0xff5418);
    } else {
      c.near = 48;
      c.position.set(x, alt + roadCam.position.y - roadHeight + 1.5, z);
      c.quaternion.copy(roadCam.quaternion);
    }
    c.updateProjectionMatrix();
    this.sea.position.y = fly ? -16 : -4;
    this.scene.background = bg;
    this.scene.fog.density = fly
      ? 0.000018
      : options.weather === "mist"
        ? 0.0017
        : options.weather === "rain"
          ? 0.00051
          : 0.000102;
    this.scene.fog.color.setHex(
      options.light === "blue"
        ? 0x718098
        : options.weather !== "clear"
          ? 0x96a6b1
          : options.light === "day"
            ? 0xc0dfec
            : 0xffe0b9,
    );
    this.land.material.color.setHex(!fly && options.light === "blue" ? 0x8193aa : 0xffffff);
    renderer.render(this.scene, c);
  }
}
