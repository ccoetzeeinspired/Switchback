// Sketch fictional roads on top of the actual terrain. No routing service or network.
function sketchCourse(region, points, name) {
  if (points.length < 2 || points.length > 150) throw Error("Choose 2 to 150 points.");
  const path = [],
    starts = [];
  let len = 0;
  for (const coord of points) {
    if (!region.contains(coord)) throw Error("Choose points inside the map.");
    const point = region.project(coord),
      prev = path.at(-1);
    if (prev) {
      const gap = Math.hypot(point[0] - prev[0], point[1] - prev[1]);
      if (gap < 30) continue;
      len += gap;
    }
    path.push(point);
    starts.push(len);
  }
  if (len < 150 || len > 300000) throw Error("Sketch 150 metres to 300 km.");
  const coords = [],
    heights = [],
    n = Math.ceil(len / 20),
    step = len / n;
  let leg = 1,
    water = 0;
  for (let i = 0; i <= n; i++) {
    const d = step * i;
    while (leg < starts.length - 1 && starts[leg] < d) leg++;
    const t = (d - starts[leg - 1]) / (starts[leg] - starts[leg - 1]);
    const [x, z] = path[leg - 1].map((v, j) => v + t * (path[leg][j] - v));
    coords.push([num(region.n - z / region.dz, 6), num(region.w + x / region.dx, 6)]);
    if (region.cell(x, z) >> 13 === 4) water++;
    heights.push(region.heightAt(x, z));
  }
  // Roofs and cliffs are not roads. Smooth the surface and limit the virtual grade to 10%.
  let profile = heights;
  for (let j = 0; j < 3; j++) {
    const prev = profile;
    profile = prev.map((_, i) => {
      let v = 0;
      for (let k = -4; k <= 4; k++) v += prev[clamp(i + k, 0, n)];
      return v / 9;
    });
  }
  // Constrain peaks from both sides to avoid cumulative height drift.
  for (let j = 0; j < 2; j++) {
    const sign = j ? 1 : -1;
    for (let i = 1; i <= n; i++) {
      const idx = sign > 0 ? i : n - i;
      profile[idx] = Math.min(profile[idx], profile[idx - sign] + step * 0.1);
    }
  }
  return {
    ...makeRoute(name || "Sketch ride", "Coast", len, profile),
    coords,
    sketch: true,
    origin:
      "Virtual road · terrain smoothed to ±10%" +
      (water ? " · " + Math.round((water * 100) / (n + 1)) + "% over water" : ""),
  };
}
const capeBase = Atlas.regions.at(-1);
const postcards = [
  [
    "Atlantic balconies",
    [
      [-33.909, 18.405],
      [-33.914, 18.394],
      [-33.923, 18.389],
      [-33.934, 18.383],
      [-33.945, 18.382],
      [-33.954, 18.383],
      [-33.964, 18.382],
      [-33.976, 18.372],
      [-33.984, 18.365],
      [-33.986, 18.359],
    ],
  ],
  [
    "Above the city",
    [
      [-33.921, 18.431],
      [-33.928, 18.423],
      [-33.938, 18.422],
      [-33.941, 18.411],
      [-33.945, 18.406],
      [-33.944, 18.398],
      [-33.938, 18.397],
      [-33.932, 18.394],
      [-33.927, 18.396],
      [-33.918, 18.402],
    ],
  ],
  [
    "Table Mountain crossing",
    [
      [-33.943, 18.421],
      [-33.951, 18.418],
      [-33.954, 18.406],
      [-33.96, 18.396],
      [-33.965, 18.405],
      [-33.966, 18.418],
      [-33.975, 18.413],
      [-33.98, 18.425],
      [-33.991, 18.423],
      [-34.004, 18.414],
      [-34.011, 18.419],
    ],
  ],
];
postcards.forEach(([name, points], i) =>
  book.splice(1 + i, 0, { ...sketchCourse(capeBase, points, name), key: "stockMap" + i, stock: true }),
);
populate();
const designer = document.createElement("dialog");
designer.id = "designer";
designer.innerHTML = `<div class=row><h2>Draw a course</h2><button id=exitMap>Close</button></div>
<select id=landSelect aria-label="Terrain region"></select>
<p>Tap the map to add points. Drag to pan. The road follows your sketch and can cross water or cliffs. Indoor use only.</p>
<div class=row><button id=zoomOut>−</button><button id=zoomIn>+</button><button id=undoPoint>Undo</button><button id=clearPoints>Clear</button></div>
<canvas id=surveyMap width=940 height=840></canvas>
<p id=mapSummary role=status></p>
<input id=mapAlias placeholder="Course name" maxlength=36 aria-label="Course name">
<button class=cta id=traceRoute>Preview course →</button>
<p class=credit>Copernicus WorldDEM-30 · ESA WorldCover 2021. Full credits in Offline terrain packs.</p>`;
document.body.append(designer);
$("library").insertAdjacentHTML(
  "beforeend",
  '<button class="mapLink" onclick="openDesigner()">Draw on a map ↗</button>',
);
$("hero")
  .parentNode.querySelector(".three")
  .insertAdjacentHTML(
    "afterend",
    `<section id="explore">
<small class=kicker>Field trips · Cape Peninsula</small>
<h2 id=travelTitle>Atlantic balconies</h2>
<p id=travelDesc></p><div class=row><button id=travelGo>Explore in 3D</button><button id=travelMore>Next ↗</button></div>
<button class=mapLink onclick="openDesigner()">Draw your own course</button>
</section>`,
  );
let tripIndex = 0;
function pickTrip() {
  const a = book.find((a) => a.key === "stockMap" + tripIndex);
  $("travelTitle").textContent = a.name;
  $("travelDesc").textContent = num(a.len / 1000, 1) + " km · ↑ " + a.gain + " m · Virtual road";
  $("travelGo").onclick = () => {
    loadRoute(a.key);
    scout.mode = engine && !rendererError && rider.graphics !== "lite" ? "air" : "road";
    scout.pos = route.len * 0.41;
    scout.radius = 2100;
    scoutDraw();
    $("preview").scrollIntoView({ block: "center" });
  };
}
$("travelMore").onclick = () => {
  tripIndex = (tripIndex + 1) % postcards.length;
  pickTrip();
};
pickTrip();
const pad = $("surveyMap"),
  pen = pad.getContext("2d");
let sheet,
  zoom,
  center,
  controlPoints = [],
  draftCourse,
  dragStart;
function openDesigner() {
  $("landSelect").replaceChildren();
  Atlas.regions.forEach((r, i) => (add("option", $("landSelect"), r.name).value = i));
  designer.showModal();
  selectRegion();
}
function selectRegion() {
  sheet = Atlas.regions[+$("landSelect").value];
  zoom = 1;
  center = [sheet.width / 2, sheet.height / 2];
  controlPoints = [];
  paintSheet();
}
function scaleMap() {
  return Math.min(922 / sheet.width, 822 / sheet.height) * zoom;
}
function paintSheet() {
  const k = scaleMap(),
    x = 470 - center[0] * k,
    y = 420 - center[1] * k;
  pen.fillStyle = "#113d42";
  pen.fillRect(0, 0, 940, 840);
  pen.drawImage(sheet.relief(), x, y, sheet.width * k, sheet.height * k);
  const points = controlPoints.map((p) => sheet.project(p)).map(([u, v]) => [x + u * k, y + v * k]);
  pen.lineJoin = pen.lineCap = "round";
  for (const [width, col] of [
    [13, "#fff3ce"],
    [7, "#f55728"],
  ]) {
    pen.beginPath();
    pen.lineWidth = width;
    pen.strokeStyle = col;
    for (const [u, v] of points) pen.lineTo(u, v);
    pen.stroke();
  }
  points.forEach(([u, v], i) => {
    pen.fillStyle = i === 0 ? "#063e33" : "#f8773c";
    pen.strokeStyle = "#fff";
    pen.lineWidth = 4;
    pen.beginPath();
    pen.arc(u, v, 10, 0, Math.PI * 2);
    pen.fill();
    pen.stroke();
  });
  pen.fillStyle = "#fff6d8";
  pen.font = "bold 26px Arial";
  pen.fillText("N ↑", 18, 40);
  const km = Math.pow(10, Math.floor(Math.log10(190 / k))) / 1000;
  pen.fillRect(18, 787, km * 1000 * k, 5);
  pen.fillText(km + " km", 18, 824);
  try {
    draftCourse = sketchCourse(sheet, controlPoints, $("mapAlias").value.trim());
    $("mapSummary").textContent =
      num(draftCourse.len / 1000, 2) + " km · ↑ " + draftCourse.gain + " m · " + draftCourse.origin;
  } catch (err) {
    draftCourse = null;
    $("mapSummary").textContent = err.message;
  }
  $("traceRoute").disabled = !draftCourse;
}
function canvasXY(e) {
  const box = pad.getBoundingClientRect();
  return [((e.clientX - box.left) * 940) / box.width, ((e.clientY - box.top) * 840) / box.height];
}
pad.onpointerdown = (e) => {
  if (!e.isPrimary) return;
  pad.setPointerCapture(e.pointerId);
  dragStart = { point: canvasXY(e), center: center.slice(), moved: false };
};
pad.onpointermove = (e) => {
  if (!dragStart || !e.isPrimary) return;
  const xy = canvasXY(e),
    delta = xy.map((v, i) => dragStart.point[i] - v);
  if (!dragStart.moved && Math.hypot(...delta) < 11) return;
  dragStart.moved = true;
  center = delta.map((v, i) =>
    clamp(dragStart.center[i] + v / scaleMap(), 0, i ? sheet.height : sheet.width),
  );
  paintSheet();
};
pad.onpointerup = (e) => {
  if (!dragStart || !e.isPrimary) return;
  if (!dragStart.moved && controlPoints.length < 150) {
    const [u, v] = canvasXY(e),
      x = (u - 470) / scaleMap() + center[0],
      z = (v - 420) / scaleMap() + center[1];
    const coord = [sheet.n - z / sheet.dz, sheet.w + x / sheet.dx];
    if (sheet.contains(coord)) controlPoints.push(coord);
  }
  dragStart = null;
  paintSheet();
};
pad.onpointercancel = () => (dragStart = null);
$("zoomIn").onclick = () => {
  zoom = Math.min(64, zoom * 1.8);
  paintSheet();
};
$("zoomOut").onclick = () => {
  zoom = Math.max(1, zoom / 1.8);
  paintSheet();
};
$("clearPoints").onclick = () => {
  controlPoints = [];
  paintSheet();
};
$("undoPoint").onclick = () => {
  controlPoints.pop();
  paintSheet();
};
$("landSelect").onchange = selectRegion;
$("exitMap").onclick = () => designer.close();
$("traceRoute").onclick = () => {
  paintSheet();
  if (!draftCourse) return;
  designer.close();
  setRoute(draftCourse);
  $("prompt").hidden = true;
  statusMsg("Indoor course created. Use Save route to keep it.");
};
$("hero").insertAdjacentHTML("beforeend", '<button id="demoField">Try race demo →</button>');
$("demoField").hidden = connected;
let preDemo = null;
function restoreDemo() {
  if (!preDemo) return;
  const snapshot = preDemo;
  preDemo = null;
  route = snapshot.route;
  sourceRoute = snapshot.sourceRoute;
  currentKey = snapshot.currentKey;
  populate();
  setStyle(snapshot.terrain);
}
$("demoField").onclick = () => {
  if (inRide || connected) return;
  preDemo = { route, sourceRoute, currentKey, terrain };
  const cape = book.find((x) => x.key === "personal" && x.cape);
  const course = cape || book.find((x) => x.key === "stockMap0");
  setRoute(course, course.key);
  $("prompt").hidden = true;
  const km = cape ? 98.65 : 0;
  $("begin").value = km;
  $("end").value = km + 1.8;
  cut();
  route.name = "Atlantic sprint";
  const prior = config.opposition;
  try {
    config.opposition = "club";
    setStyle(true);
    if (!connected) startRide();
  } finally {
    config.opposition = prior;
  }
};
