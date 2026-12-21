// Everything here is local to this installation.
const defaults = {
  name: "Rider",
  weight: 75,
  bike: 10,
  height: 175,
  ftp: 180,
  cadence: 85,
  headwind: 0,
  difficulty: 50,
  cap: 200,
  position: "Hoods",
  graphics: "auto",
  kit: "orange",
};
let rider = { ...defaults, ...JSON.parse(localStorage.getItem("profile") || "{}") },
  terrain = false,
  gear = 12,
  sourceRoute,
  book = [],
  movieURL = "",
  engine,
  rendererError = false,
  records = [],
  started,
  ascent = 0,
  peak = 0,
  zoneTimes = [],
  currentKey = "",
  lastSaved = -1;
const zoneLimits = [0.55, 0.75, 0.9, 1.05, 1.2, 1.5, Infinity],
  zoneNames = ["Recovery", "Endurance", "Tempo", "Threshold", "VO₂ max", "Anaerobic", "Sprint"],
  paint = ["#82b9af", "#4c99bd", "#5eab5e", "#e5af43", "#ec773b", "#ca484b", "#9c518b"];
const zone = (w) => zoneLimits.findIndex((v) => w <= rider.ftp * v);
const num = (n, d = 0) => Number(n.toFixed(d));
const timeText = (s) => Math.floor(s / 3600) + "h " + Math.floor((s % 3600) / 60) + "m";
function add(tag, parent, text, cls) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  parent.append(e);
  return e;
}
function setupProfile() {
  for (let [key, label, lo, hi, step] of [
    ["name", "Name"],
    ["weight", "Body · kg", 25, 220, 0.1],
    ["bike", "Bike + kit · kg", 1, 50, 0.1],
    ["height", "Height · cm", 110, 240],
    ["ftp", "FTP · W", 40, 600],
    ["cadence", "Preferred rpm", 40, 140],
    ["position", "Position"],
    ["headwind", "Headwind · km/h", -40, 40],
    ["difficulty", "Hill feel · %", 0, 100],
    ["cap", "ERG cap · W", 90, 300],
  ]) {
    const field = add("label", $(Object.keys(defaults).indexOf(key) < 6 ? "identity" : "setup"), label);
    const input = add(key === "position" ? "select" : "input", field);
    input.id = "field" + key;
    if (key === "position") for (let n of ["Upright", "Hoods", "Drops", "Aero"]) add("option", input, n);
    else if (lo) Object.assign(input, { type: "number", min: lo, max: hi, step: step || 1 });
    else input.maxLength = 36;
    input.required = true;
    input.value = rider[key];
  }
  $("graphics").value = rider.graphics;
  $("fieldkit").value = rider.kit;
  drawZones();
}
function drawZones() {
  $("zones").replaceChildren();
  zoneNames.forEach((n, i) => {
    let r = add("div", $("zones"), null, "row"),
      l = add("b", r, "Z" + (i + 1) + " " + n);
    l.style.borderLeft = "6px solid " + paint[i];
    l.style.paddingLeft = "8px";
    add(
      "span",
      r,
      (i ? Math.floor(rider.ftp * zoneLimits[i - 1]) + 1 : 0) +
        (i === 6 ? "+" : "–" + Math.floor(rider.ftp * zoneLimits[i])) +
        " W",
    );
  });
}
function saveProfile(e) {
  e.preventDefault();
  for (let k in defaults) {
    let v = $(k === "graphics" ? k : "field" + k).value;
    rider[k] = typeof defaults[k] === "number" ? +v : v.trim();
  }
  localStorage.setItem("profile", JSON.stringify(rider));
  drawZones();
  if (plan.custom && !plan.ends) customWorkout();
  if (plan.assessment === "ramp") workout(0);
  statusMsg("Profile saved · " + rider.name);
  window.scrollTo(0, 0);
}
function speedStep(v, w, g, dt) {
  return Engine.speed(v, w, g, dt, rider);
}
function gradeAt(a, i) {
  return (100 * ((a.heights[i + 1] ?? a.heights[i]) - a.heights[i]) * (a.heights.length - 1)) / a.len;
}
function estimate(a, seconds = false) {
  let t = 0,
    ds = a.len / (a.heights.length - 1),
    v = 6,
    w = terrain ? rider.ftp * 0.65 : base();
  for (let i = 0; i < a.heights.length - 1; i++) {
    let g = clamp(gradeAt(a, i), -20, 20);
    const effort = terrain ? w : clamp(w + 6 * g, 50, rider.cap);
    for (let k = 0; k < 5; k++) {
      v = speedStep(v, effort, g, Math.min(0.9, ds / 5 / Math.max(1, v)));
      t += ds / 5 / Math.max(0.35, v);
    }
  }
  if (seconds) return t;
  return t > 3600 ? timeText(t) : Math.ceil(t / 60) + " min";
}
function setStyle(on) {
  terrain = on;
  $("terrain").classList.toggle("on", on);
  $("erg").classList.toggle("on", !on);
  $("styleNote").textContent = on
    ? "Experimental · KICKR simulation. Shift 1–24 to adjust resistance. Start in an easy gear. Terrain has no wattage cap."
    : "ERG adjusts your target by 6 W per gradient point. Capped at " + rider.cap + " W.";
  if (!view) preview();
}
function free() {
  return !testRoute && ((terrain && view === 0) || (view === 1 && plan.assessment === "twenty"));
}
function shift(dir) {
  if (free()) {
    gear = clamp(gear + dir, 1, 24);
    nextSend = 0;
    render(0);
  } else adjust(dir * 5);
}
function toolbar() {
  gear = 12;
  $("down").textContent = free() ? "− Easier" : "− 5 W";
  $("up").textContent = free() ? "+ Harder" : "+ 5 W";
  $("targetLabel").textContent = free() ? "Gear" : "Target · W";
  $("mode").textContent =
    (real ? "KICKR" : "DEMO") +
    " · " +
    (free() ? "Terrain" : view ? "Workout" : testRoute ? "Quick test" : "ERG") +
    (real ? "" : " · Simulated");
}
function cells(node, items) {
  node.replaceChildren();
  for (let [l, v] of items) {
    const box = add("div", node);
    add("small", box, l);
    add("b", box, v);
  }
}
function customWorkout() {
  let blocks = $("intervals")
    .value.trim()
    .split(/\n+/)
    .map((s) => s.trim().split(/[ ,]+/).map(Number));
  if (
    !blocks.length ||
    blocks.some((b) => b.length !== 2 || !(b[0] >= 0.1 && b[0] <= 180 && b[1] >= 10 && b[1] <= 200)) ||
    blocks.reduce((v, b) => v + b[0], 0) > 360
  )
    return statusMsg("Use minutes and % FTP on each line, up to 360 minutes total.");
  let heights = [];
  for (let [m, p] of blocks) for (let i = 0; i < Math.round(m * 60); i++) heights.push(p / 100);
  plan = {
    name: "Custom intervals",
    type: "Forest",
    len: heights.length,
    blocks: blocks.map(([m, p]) => [m, p / 100]),
    heights,
    custom: true,
  };
  localStorage.setItem("intervals", $("intervals").value);
  statusMsg("");
  if (view === 1) preview();
}
function setRoute(a, key = "") {
  detach();
  route = sourceRoute = a;
  currentKey = key;
  populate();
  tab(0);
}
function toggleBuilder() {
  $("prompt").hidden = !$("prompt").hidden;
  if (!$("prompt").hidden) $("wish").focus();
}
function populate() {
  let l = $("routes");
  l.replaceChildren();
  for (let [key, name] of [["", "Current route"], ...book.map((r) => [r.key, r.name])])
    add("option", l, name).value = key;
  l.value = currentKey;
  $("remove").hidden = !currentKey || currentKey === "personal" || currentKey.startsWith("stock");
}
function loadRoute(key) {
  let r = book.find((a) => a.key === key);
  if (r) {
    setRoute(r, key);
    $("prompt").hidden = true;
  } else populate();
}
function persist() {
  try {
    localStorage.setItem(
      "library",
      JSON.stringify(book.filter((r) => r.key !== "personal" && !r.stock)),
    );
    return true;
  } catch {
    statusMsg("Route storage full. Remove an old saved route.");
    return false;
  }
}
function saveRoute() {
  const field = $("routeAlias");
  let name = field.value.trim() || route.name;
  let r = { ...route, stock: false, key: String(Date.now()), name };
  book.push(r);
  if (!persist()) {
    book.pop();
    return;
  }
  currentKey = r.key;
  populate();
  field.value = "";
  statusMsg("Saved " + name + " on this device.");
}
function removeRoute() {
  if (!currentKey || currentKey === "personal" || currentKey.startsWith("stock")) return;
  book = book.filter((a) => a.key !== currentKey);
  currentKey = "";
  persist();
  populate();
  statusMsg("Removed from saved routes. You can still save the current route.");
}
function whole() {
  route = sourceRoute;
  detach();
  preview();
}
function reverseRoute() {
  let a = route;
  detach();
  route = {
    ...a,
    leg: null,
    ...makeRoute(a.name + " · Reverse", a.type, a.len, [...a.heights].reverse()),
    coords: a.coords ? [...a.coords].reverse() : null,
    times: null,
    reverse: !a.reverse,
  };
  preview();
}
function cut() {
  let a = sourceRoute,
    n = a.heights.length - 1,
    i = Math.round(((+$("begin").value * 1000) / a.len) * n),
    j = Math.round(((+$("end").value * 1000) / a.len) * n);
  if (!(i >= 0 && i + 2 <= j && j <= n))
    return statusMsg("Select a section inside this route, at least two samples long.");
  detach();
  route = {
    ...a,
    ...makeRoute(
      a.name + " · " + num((i * a.len) / n / 1000, 1) + "–" + num((j * a.len) / n / 1000, 1) + " km",
      a.type,
      ((j - i) * a.len) / n,
      a.heights.slice(i, j + 1),
    ),
    leg: null,
    coords: a.coords?.slice(i, j + 1),
    times: a.times?.slice(i, j + 1),
    startKm: (a.startKm || 0) + (a.len * (a.reverse ? n - j : i)) / n / 1000,
  };
  preview();
}
function drawMap(a) {
  const c = $("map").getContext("2d");
  $("map").hidden = !a.coords;
  if (!a.coords) return;
  c.clearRect(0, 0, 800, 380);
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  const pts = a.coords.map(([lat, lon]) => {
    let x = lon * Math.cos((a.coords[0][0] * Math.PI) / 180),
      y = -lat;
    left = Math.min(x, left);
    right = Math.max(x, right);
    top = Math.min(y, top);
    bottom = Math.max(y, bottom);
    return [x, y];
  });
  let s = Math.min(740 / (right - left || 0.000001), 320 / (bottom - top || 0.000001));
  const xy = ([x, y]) => [400 + (x - (left + right) / 2) * s, 190 + (y - (top + bottom) / 2) * s];
  const region = Atlas.regionFor(a);
  if (region) {
    const [x, y] = xy([region.w * Math.cos((a.coords[0][0] * Math.PI) / 180), -region.n]);
    const [u, v] = xy([region.e * Math.cos((a.coords[0][0] * Math.PI) / 180), -region.s]);
    c.fillStyle = "#397e91";
    c.fillRect(0, 0, 800, 380);
    c.drawImage(region.relief(), x, y, u - x, v - y);
    c.fillStyle = "#fff7";
    c.fillRect(0, 0, 800, 380);
  }
  c.lineCap = "round";
  c.lineJoin = "round";
  for (let j = 0; j < 2; j++) {
    c.lineWidth = j ? 6 : 12;
    c.strokeStyle = j ? "#14665a" : "#ffffff";
    c.beginPath();
    pts.forEach((p) => c.lineTo(...xy(p)));
    c.stroke();
  }
  c.fillStyle = "#48655d";
  c.font = "bold 19px Arial";
  c.fillText("N ↑", 24, 38);
  for (let i of [0, pts.length - 1]) {
    let [x, y] = xy(pts[i]);
    c.fillStyle = i ? "#ff7432" : "#103b35";
    c.beginPath();
    c.arc(x, y, 9, 0, 7);
    c.fill();
  }
  c.fillStyle = "#103b35";
  c.fillText("● Start", 24, 304);
  c.fillStyle = "#b54315";
  c.fillText("● Finish", 24, 340);
}
let syncRoute;
function routeInfo() {
  const a = route;
  $("syncLabel").hidden = !a.times;
  if (syncRoute !== a) {
    syncRoute = a;
    $("syncGPX").checked = !!a.times;
  }
  $("routeName").textContent = a.name;
  $("eta").textContent = "≈ " + estimate(a);
  $("source").textContent =
    (a.origin || "Generated locally") + " · " + (terrain ? "ETA at 65% FTP" : "ETA at ERG targets");
  let down = 0,
    steep = 0,
    peak = -Infinity;
  a.heights.forEach((v, i) => {
    peak = Math.max(peak, v);
    if (i) down += Math.max(0, a.heights[i - 1] - v);
    steep = Math.max(steep, gradeAt(a, i));
  });
  cells($("climbStats"), [
    ["Descent", Math.round(down) + " m"],
    ["High point", Math.round(peak) + " m"],
    ["Max rise", num(steep, 1) + "%"],
  ]);
  drawMap(a);
  $("splits").replaceChildren();
  if (a === sourceRoute) {
    $("begin").value = 0;
    $("end").value = num(a.len / 1000, 3);
  }
  if (sourceRoute.cape && sourceRoute.len > 100000 && !sourceRoute.reverse) {
    for (let [name, x, y] of [
      ["Start", 0, 10],
      ["Smitswinkel", 43, 51],
      ["Chapman’s Peak", 76, 85],
      ["Suikerbossie", 89, 94],
      ["Finish", 99, sourceRoute.len / 1000],
    ]) {
      add("button", $("splits"), name).onclick = () => {
        $("begin").value = x;
        $("end").value = y;
        cut();
      };
    }
  }
}
function initStudio() {
  setupProfile();
  $("intervals").value = localStorage.getItem("intervals") || $("intervals").value;
  book = JSON.parse(localStorage.getItem("library") || "[]");
  if (window.privateTrack) {
    let initial = route;
    importGPX(window.privateTrack);
    if (route !== initial) {
      let cape = route.name.includes("Cape Town Cycle Tour") && Math.abs(route.len - 108869) < 200;
      let track = { ...route, cape, key: "personal", type: "Coast" };
      if (cape) {
        track.times = null;
      }
      if (cape)
        Object.assign(track, {
          name: "Cape Town Cycle Tour · 2025",
          origin: "quaeldich.de · third-party GPX · smoothed elevation",
        });
      book.unshift(track);
      setRoute(track, "personal");
      statusMsg("");
      $("prompt").hidden = true;
    }
  }
  populate();
  setStyle(false);
}

function detach() {
  const v = $("video");
  v.pause();
  v.hidden = true;
  if (movieURL) {
    URL.revokeObjectURL(movieURL);
    v.removeAttribute("src");
    v.load();
  }
  movieURL = "";
  $("film").value = "";
  $("videoState").textContent = "";
}
$("film").onchange = (e) => {
  let file = e.target.files[0];
  if (!file) return;
  if (movieURL) URL.revokeObjectURL(movieURL);
  const v = $("video");
  movieURL = URL.createObjectURL(file);
  v.onloadedmetadata = () => {
    if (!Number.isFinite(v.duration)) return detach();
    $("inTime").value = 0;
    $("outTime").value = num(v.duration, 2);
    $("videoState").textContent = file.name + " · " + fmt(v.duration) + " · ready";
  };
  v.onerror = () => {
    if (movieURL) {
      detach();
      $("videoState").textContent = "Unsupported video. Try H.264 MP4.";
    }
  };
  v.src = movieURL;
};
function showScene(a, d, grade) {
  let useVideo = !!movieURL && !view && !testRoute && inRide && $("video").readyState > 0;
  let gl = !useVideo && rider.graphics !== "lite" && !rendererError && !!window.SwitchWorld;
  $("video").hidden = !useVideo;
  $("road").hidden = useVideo || gl;
  $("gl").hidden = !gl;
  if (useVideo) {
    const v = $("video"),
      start = clamp(+$("inTime").value, 0, v.duration),
      end = clamp(+$("outTime").value, 0, v.duration);
    let progress = d / a.len,
      factor = 1;
    if (a.times && $("syncGPX").checked) {
      const n = a.times.length - 1,
        i = Math.min(n - 1, Math.floor(progress * n)),
        span = a.times[n] - a.times[0];
      if (span > 0) {
        factor = ((a.times[i + 1] - a.times[i]) * n) / span;
        progress = (a.times[i] - a.times[0] + (progress * n - i) * (a.times[i + 1] - a.times[i])) / span;
      }
    }
    const t = start + progress * (end - start);
    if (!v.seeking && Math.abs(v.currentTime - t) > 0.8) v.currentTime = t;
    if (!running || velocity < 0.1 || end <= start) v.pause();
    else {
      v.playbackRate = clamp((factor * (end - start) * velocity) / a.len, 0.25, 3.5);
      if (v.paused && !v.ended)
        v.play().catch((e) => {
          if (e.name !== "AbortError" && inRide && running) {
            detach();
            statusMsg("Video unavailable. Returning to scenery.");
          }
        });
    }
  } else if (gl) {
    try {
      engine ??= new SwitchWorld($("gl"));
      // Only the animation loop submits live frames. A physics tick must never
      // overwrite a projected frame with the older, unprojected positions.
      if (inRide && running && engine.a === a && lastFrame) return;
      engine.draw(a, d, window.sceneState?.());
      if (inRide && running) lastFrame = performance.now();
    } catch (e) {
      rendererError = true;
      console.warn(e);
      showScene(a, d, grade);
    }
  } else scene(d, a.type, grade);
}
let lastFrame = 0;
function animate(now) {
  if (inRide && running && !$("gl").hidden && engine && now - lastFrame >= 32) {
    lastFrame = now;
    const a = testRoute || (view ? plan : route);
    // The camera, wheels, pedals, ghost and race field share one bounded clock.
    const lead = clamp((performance.now() - last) / 1000, 0, 0.15);
    const x = dist + velocity * lead;
    try {
      engine.draw(a, view ? x % plan.len : Math.min(x, a.len), sceneState(lead));
    } catch {
      rendererError = true;
    }
  }
  requestAnimationFrame(animate);
}
window.addEventListener("load", () => {
  requestAnimationFrame(animate);
  window.addEventListener("resize", () => {
    if (inRide && !running) render(0);
    else if (!inRide && view === 0 && typeof scout !== "undefined" && scout.course === route)
      scoutDraw();
    else if (!inRide && view < 2) showScene(view ? plan : route, 0, 0);
  });
});
function recordStart() {
  records = [];
  started = Date.now();
  replayStored = false;
  startGhost();
  peak = ascent = 0;
  zoneTimes = zoneLimits.map(() => 0);
  lastSaved = -1;
}
function record(dt, grade) {
  let z = zone(power);
  peak = Math.max(peak, power);
  ascent += Math.max(0, (velocity * dt * grade) / 100);
  zoneTimes[z] += dt;
  let sec = Math.floor(elapsed);
  if (sec !== lastSaved) {
    lastSaved = sec;
    records.push([
      sec,
      Math.round(dist),
      power,
      rpmNow(),
      num(velocity, 2),
      num(grade, 1),
      Math.round(ascent),
      heart() || 0,
      real ? aux(2) : null,
    ]);
    if (sec > 0 && sec % 30 === 0) checkpoint();
  }
  let rpmDiff = rpmNow() - rider.cadence;
  const label =
    real && !rpmNow() ? "–" : Math.abs(rpmDiff) <= 3 ? "On pace" : (rpmDiff > 0 ? "+" : "") + rpmDiff;
  cells($("fitness"), [
    ["Zone", "Z" + (z + 1)],
    ["RPM Δ", label],
    ["Climb", Math.round(ascent) + " m"],
    ["Work", Math.round(energy / 1000) + " kJ"],
  ]);
  $("fitness").firstChild.style.borderBottom = "3px solid " + paint[z];
}
function snapshot() {
  let a = testRoute || (view ? plan : route);
  return {
    courseReplay: !view && !testRoute,
    routeId: routeId(a),
    complete: view ? elapsed >= a.len : dist >= a.len - 0.5,
    name: a.name,
    date: new Date(started).toLocaleDateString(),
    mode: real ? "KICKR" : "Demo",
    style: free() ? "Terrain" : "ERG",
    sec: elapsed,
    km: (dist / 1000).toFixed(2),
    avg: Math.round(energy / (elapsed || 1)),
    peak,
    ascent: Math.round(ascent),
    work: Math.round(energy / 1000),
    zones: zoneTimes.map(Math.round),
    ftp: rider.ftp,
    started,
  };
}
function database() {
  return new Promise((resolve, reject) => {
    let q = indexedDB.open("switchback-recordings", 1);
    q.onupgradeneeded = () => q.result.createObjectStore("samples");
    q.onsuccess = () => resolve(q.result);
    q.onerror = () => reject(q.error);
  });
}
const dbReady = database().catch(() => null);
async function samples(action, key, value) {
  let db = await dbReady;
  if (!db) throw Error("No database");
  return new Promise((resolve, reject) => {
    let tx = db.transaction("samples", action === "get" ? "readonly" : "readwrite"),
      s = tx.objectStore("samples");
    let q = action === "put" || action === "add" ? s[action](value, key) : s[action](key);
    tx.oncomplete = () => resolve(q.result);
    tx.onabort = () => reject(tx.error);
  });
}
let replayStored = false;
function storeCourse() {
  if (replayStored || testRoute || view) return;
  const course = courseSnapshot(),
    id = started;
  if (!course) return;
  replayStored = true;
  samples("put", "course-" + id, course).catch(() => {
    if (started === id) {
      replayStored = false;
      statusMsg("Course replay unavailable.");
    }
  });
}
function checkpoint() {
  storeCourse();
  let r = enrich(snapshot());
  samples("put", "draft", { r, rows: records.slice() }).catch(() => {});
}
async function recover() {
  let draft = await samples("get", "draft").catch(() => null);
  if (draft && !historyList.some((r) => r.started === draft.r.started)) {
    draft.r.name += " · recovered";
    await samples("put", draft.r.started, draft.rows);
    historyList.unshift(draft.r);
    localStorage.setItem("rides", JSON.stringify(historyList));
    statusMsg("An interrupted ride was recovered in the ride log.");
  }
  if (draft) await samples("delete", "draft");
}
function saveSummary() {
  storeCourse();
  const s = enrich(snapshot());
  historyList.unshift(s);
  try {
    localStorage.setItem("rides", JSON.stringify(historyList));
  } catch {
    statusMsg("Storage full. Could not save summary.");
    return;
  }
  samples("put", s.started, records)
    .then(() => samples("delete", "draft"))
    .catch(() => statusMsg("Summary saved. Per-second data unavailable."));
}
function tcx(r, rows) {
  let iso = (s) => new Date(r.started + s * 1000).toISOString();
  let points = rows
    .map(
      ([s, d, w, c, v, g, m, hr]) =>
        "<Trackpoint><Time>" +
        iso(s) +
        "</Time><DistanceMeters>" +
        d +
        "</DistanceMeters>" +
        (hr ? "<HeartRateBpm><Value>" + Math.min(255, hr) + "</Value></HeartRateBpm>" : "") +
        "<Cadence>" +
        clamp(c, 0, 254) +
        '</Cadence><Extensions><TPX xmlns="http://www.garmin.com/xmlschemas/ActivityExtension/v2"><Speed>' +
        v +
        "</Speed><Watts>" +
        w +
        "</Watts></TPX></Extensions></Trackpoint>",
    )
    .join("");
  return (
    '<?xml version="1.0" encoding="UTF-8"?><TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity Sport="Biking"><Id>' +
    iso(0) +
    '</Id><Lap StartTime="' +
    iso(0) +
    '"><TotalTimeSeconds>' +
    num(r.sec, 1) +
    "</TotalTimeSeconds><DistanceMeters>" +
    rows[rows.length - 1][1] +
    "</DistanceMeters><Calories>0</Calories><Intensity>Active</Intensity><TriggerMethod>Manual</TriggerMethod><Track>" +
    points +
    "</Track></Lap><Notes>Switchback " +
    r.mode +
    " · " +
    r.style +
    "</Notes></Activity></Activities></TrainingCenterDatabase>"
  );
}
async function exportRide(r, csv = false) {
  let rows = await samples("get", r.started).catch(() => null);
  if (!rows?.length) return statusMsg("No recorded samples for this ride.");
  let xml = csv ? csvRows(rows) : tcx(r, rows);
  if (native?.saveActivity) native.saveActivity(xml);
  else {
    let a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([xml], { type: csv ? "text/csv" : "application/xml" }));
    a.download = "Switchback-" + r.started + (csv ? ".csv" : ".tcx");
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
}
function historyView() {
  const el = $("history");
  el.replaceChildren();
  add("h1", el, "Ride log");
  importPanel(el);
  const rides = historyList.filter((r) => r.mode === "KICKR");
  const sum = (k) => rides.reduce((x, r) => x + (+r[k] || 0), 0);
  let banner = add("section", el, null, "summary");
  add("small", banner, "KICKR · " + rides.length + " sessions");
  add(
    "h2",
    banner,
    num(sum("km"), 1) + " km   ·   " + timeText(sum("sec")) + "   ·   " + sum("ascent") + " m",
  );
  totals(el);
  if (!historyList.length) add("p", el, "Your saved rides will appear here.");
  for (let r of historyList) {
    const card = add("section", el);
    add("small", card, r.date + " · " + r.mode + " " + (r.style || ""));
    add("h2", card, r.name);
    add("p", card, fmt(r.sec) + " · " + r.km + " km · " + r.avg + " W avg");
    if (!r.started) continue;
    add("p", card, r.peak + " W peak · " + r.ascent + " m climbed · " + r.work + " kJ");
    statsHistory(el, card, r);
    let strip = add("div", card, null, "zonestrip");
    r.zones.forEach((t, i) => {
      if (t) {
        let bar = add("div", strip);
        bar.style.flex = t;
        bar.style.background = paint[i];
      }
    });
    let more = add("details", card);
    add("summary", more, "Power trace, best efforts & zone times");
    more.ontoggle = async () => {
      if (!more.open || more.childElementCount > 1) return;
      r.zones.forEach((t, i) => {
        if (t) add("p", more, "Z" + (i + 1) + " · " + zoneNames[i] + " · " + fmt(t));
      });
      const rows = await samples("get", r.started).catch(() => null);
      if (!rows?.length) return;
      const series = rows.map((row) => row[2]);
      traceInspector(more, rows);
      add("button", more, "Export CSV").onclick = () => exportRide(r, true);
      for (let n of [5, 60, 300, 1200]) {
        if (series.length < n) continue;
        let rolling = 0,
          best = 0;
        series.forEach((w, i) => {
          rolling += w - (series[i - n] || 0);
          best = Math.max(best, rolling);
        });
        add(
          "p",
          more,
          "Best " + (n < 60 ? n + " s" : n / 60 + " min") + " · " + Math.round(best / n) + " W",
        );
      }
    };
    replayButton(card, r);
    add("button", card, "Ride file").onclick = () => exportBundle(r);
    add("button", card, "Export TCX").onclick = () => exportRide(r);
    add("button", card, "Remove").onclick = (e) => {
      const b = e.currentTarget;
      if (b.textContent === "Remove") {
        b.textContent = "Confirm removal";
        return;
      }
      historyList = historyList.filter((x) => x !== r);
      localStorage.setItem("rides", JSON.stringify(historyList));
      samples("delete", "course-" + r.started).catch(() => {});
      samples("delete", r.started).catch(() => {});
      historyView();
    };
  }
}

let ghostRows = null;
function routeId(a) {
  let sum = 0;
  for (let n of a.heights) sum = (Math.imul(sum, 31) + Math.round(n * 10)) | 0;
  return a.name + "-" + Math.round(a.len) + "-" + sum;
}
function bestFor(a) {
  let id = routeId(a);
  return historyList
    .filter((x) => x.routeId === id && x.complete && x.mode === "KICKR")
    .sort((l, r) => l.sec - r.sec)[0];
}
function showBest() {
  let best = bestFor(route);
  $("best").textContent = best ? "Personal best · " + fmt(best.sec) + " · automatic ghost" : "";
}
async function startGhost() {
  ghostRows = null;
  $("ghost").hidden = true;
  if (view || testRoute || !real) return;
  let run = started,
    best = bestFor(route);
  if (!best) return;
  let data = await samples("get", best.started).catch(() => null);
  if (started === run && data?.length) {
    ghostRows = data;
    $("ghost").hidden = false;
  }
}
function updateGhost() {
  if (!ghostRows) return;
  const i = Math.floor(elapsed),
    d = i >= ghostRows.length ? route.len : ghostRows[i][1];
  $("ghost").textContent =
    "Personal best · " + Math.abs(Math.round(dist - d)) + " m " + (dist >= d ? "ahead" : "behind");
}

const climbCache = new WeakMap();
function climbsOf(a) {
  if (climbCache.has(a)) return climbCache.get(a);
  const h = a.heights,
    step = a.len / (h.length - 1),
    out = [];
  let bottom = 0,
    top = 0;
  for (let i = 1; i < h.length; i++) {
    if (h[i] >= h[top]) top = i;
    if (h[i] < h[bottom] || h[top] - h[i] > 6 || (i - top) * step > 240 || i === h.length - 1) {
      const rise = h[top] - h[bottom],
        span = (top - bottom) * step;
      if (rise >= 18 && span >= 180 && rise / span > 0.017)
        out.push({ start: bottom * step, end: top * step, rise, grade: (rise * 100) / span });
      bottom = top = i;
    }
  }
  climbCache.set(a, out);
  return out;
}
function showClimbs(a) {
  const climbs = climbsOf(a);
  $("ascentList").hidden = !climbs.length;
  $("ascentTitle").textContent = climbs.length + " detected climb" + (climbs.length === 1 ? "" : "s");
  $("ramps").replaceChildren();
  for (let c of climbs) {
    add(
      "p",
      $("ramps"),
      num(c.start / 1000, 2) +
        "–" +
        num(c.end / 1000, 2) +
        " km · ↑ " +
        Math.round(c.rise) +
        " m · " +
        num(c.grade, 1) +
        "% avg",
    );
  }
}
function guidance(a, progress) {
  if (view) {
    if (a.assessment === "twenty")
      return (
        fmt(Math.max(0, Math.ceil((elapsed < 600 ? 600 : elapsed < 1800 ? 1800 : 2100) - elapsed))) +
        " remaining in segment"
      );
    let end = 0;
    for (let i = 0; i < a.blocks.length; i++) {
      end += Math.round(a.blocks[i][0] * 60);
      if (end > elapsed) {
        const next = a.blocks[i + 1];
        return (
          "Step " +
          (i + 1) +
          "/" +
          a.blocks.length +
          " · " +
          fmt(Math.ceil(end - elapsed)) +
          (next
            ? " → " + clamp(Math.round(base() * next[1] + offset), 50, rider.cap) + " W"
            : " to finish")
        );
      }
    }
    return "Finished";
  }
  let c = climbsOf(a).find((c) => c.end > dist);
  if (!c) return Math.floor(progress * 100) + "% complete";
  if (dist >= c.start) return Math.ceil(c.end - dist) + " m to crest · " + num(c.grade, 1) + "% avg";
  const metres = c.start - dist;
  return (
    "Next climb in " +
    (metres < 1000 ? Math.ceil(metres) + " m" : num(metres / 1000, 1) + " km") +
    " · ↑ " +
    Math.round(c.rise) +
    " m"
  );
}
