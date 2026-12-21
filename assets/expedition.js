// Local map studio. Preview tools never start a trainer session.
const scout = { course: null, pos: 0, mode: "road", radius: 1900, yaw: 0, playing: false };
$("preview").insertAdjacentHTML(
  "beforeend",
  `<section id="scout">
<div class="row"><small class=kicker id="region"></small><button id="overlook">Fly over</button></div>
<div id="viewTools" hidden><div class="row"><button id="orbit">Rotate</button><button id="near">Closer</button><button id="far">Wider</button></div></div>
<input aria-label="Preview route distance" id="scrub" type=range min=0 max=10000 value=0>
<div id="survey"></div>
<div class="row"><button id="tour">▶ Tour</button><button id="fromHere">Start here</button><button id="resetPoint">Reset view</button></div>
</section>`,
);
$("routeCard").insertAdjacentHTML(
  "beforeend",
  `<details id="maps"><summary>Offline terrain packs</summary>
<p id="packName"></p><p>Load a regional JSON file from the Switchback map builder. Routes outside a pack use generated scenery. Your GPX still sets the slope.</p>
<input type=file accept=".json" id="packFile" hidden><button onclick="$('packFile').click()">Import region</button> <button id="forgetPack" hidden>Forget region</button>
<p id="packMessage" role=status></p><p class="credit">Relief produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.</p><p class="credit">© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium · CC BY 4.0 · resampled and recoloured.</p></details>`,
);
function packNames() {
  $("packName").textContent = Atlas.regions.map((r) => r.name).join(" · ");
  $("forgetPack").hidden = Atlas.regions.length < 2;
}
packNames();
let changedPack = false;
samples("get", "terrain")
  .then((pack) => {
    if (!pack || changedPack) return;
    Atlas.install(pack);
    packNames();
    if (!view && !inRide) preview();
  })
  .catch(() => {});
$("packFile").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = "";
  try {
    if (file.size > 3200000) throw Error("Use a terrain pack under 3.2 MB.");
    const pack = JSON.parse(await file.text());
    if (inRide) return;
    changedPack = true;
    Atlas.install(pack);
    packNames();
    if (!view) preview();
    $("packMessage").textContent = "Loaded. Saving locally…";
    await samples("put", "terrain", pack);
    $("packMessage").textContent = "Saved on this device.";
  } catch (err) {
    $("packMessage").textContent = "Could not load or save pack. " + err.message;
  }
};
$("forgetPack").onclick = async () => {
  changedPack = true;
  Atlas.reset();
  packNames();
  preview();
  try {
    await samples("delete", "terrain");
    $("packMessage").textContent = "Custom region removed.";
  } catch {
    $("packMessage").textContent = "Removal failed.";
  }
};
function stopScout() {
  scout.playing = false;
  cancelAnimationFrame(scout.frame);
  $("tour").textContent = "▶ Tour";
}
function setupScout() {
  stopScout();
  $("scout").hidden = view !== 0;
  if (view !== 0) return;
  const region = Atlas.regionFor(route);
  scout.course = route;
  scout.pos = 0;
  scout.mode = "road";
  scout.yaw = 0;
  $("scrub").value = 0;
  $("overlook").hidden = !region || rendererError || rider.graphics === "lite";
  $("viewTools").hidden = true;
  $("overlook").textContent = "Fly over";
  $("region").textContent =
    region && !$("overlook").hidden ? region.name + " · 3D terrain" : "Route preview";
  survey();
}
function survey() {
  const a = scout.course,
    x = scout.pos / a.len,
    i = Math.round(x * (a.heights.length - 1));
  const g = num(Engine.grade(a, scout.pos), 1);
  $("survey").textContent =
    num(scout.pos / 1000, 2) +
    " km  ·  " +
    Math.round(a.heights[i]) +
    " m  ·  " +
    (g > 0 ? "+" : "") +
    g +
    "%";
  $("fromHere").disabled = a.heights.length < 4 || scout.pos < 50 || a.len - scout.pos < 100;
}
function scoutDraw() {
  if (view || inRide || scout.course !== route) return stopScout();
  const d = scout.pos;
  survey();
  graph(route.heights, d / route.len);
  $("scrub").value = (d / route.len) * 10000;
  $("viewTools").hidden = scout.mode !== "air";
  $("overlook").textContent = scout.mode === "air" ? "Road view" : "Fly over";
  if (!rendererError && engine && !$("gl").hidden) {
    try {
      engine.draw(route, d, {
        ...sceneState(),
        live: false,
        flight: scout.mode === "air" ? scout : null,
      });
    } catch {
      stopScout();
      scout.mode = "road";
      showScene(route, d, Engine.grade(route, d));
    }
  } else showScene(route, d, Engine.grade(route, d));
}
$("scrub").oninput = () => {
  stopScout();
  scout.pos = (route.len * +$("scrub").value) / 10000;
  scoutDraw();
};
$("overlook").onclick = () => {
  scout.mode = scout.mode === "air" ? "road" : "air";
  scoutDraw();
};
$("near").onclick = () => {
  scout.radius = Math.max(280, scout.radius / 1.8);
  scoutDraw();
};
$("far").onclick = () => {
  scout.radius = Math.min(36000, scout.radius * 1.8);
  scoutDraw();
};
$("orbit").onclick = () => {
  scout.yaw += Math.PI / 4;
  scoutDraw();
};
$("resetPoint").onclick = () => {
  setupScout();
  scoutDraw();
};
$("tour").onclick = () => {
  if (scout.playing) return stopScout();
  if (scout.pos >= route.len) scout.pos = 0;
  scout.playing = true;
  $("tour").textContent = "Ⅱ Hold";
  let last = performance.now();
  function frame(now) {
    if (!scout.playing || document.hidden || view || inRide) return stopScout();
    if (now - last >= 50) {
      const dt = Math.min(0.3, (now - last) / 1000);
      last = now;
      scout.pos = Math.min(
        route.len,
        scout.pos +
          dt * (scout.mode === "air" ? Math.max(85, route.len / 115) : Math.min(48, route.len / 20)),
      );
      if (scout.mode === "air") scout.yaw += dt * 0.045;
      scoutDraw();
      if (scout.pos >= route.len) return stopScout();
    }
    scout.frame = requestAnimationFrame(frame);
  }
  scout.frame = requestAnimationFrame(frame);
};
$("fromHere").onclick = () => {
  const a = route,
    n = a.heights.length - 1,
    i = clamp(Math.round((scout.pos / a.len) * n), 1, n - 2);
  if (i < 1 || n - i < 2) return;
  const remaining = {
    ...a,
    ...makeRoute(
      a.name.split(" · From")[0] + " · From " + num(scout.pos / 1000, 1) + " km",
      a.type,
      (a.len * (n - i)) / n,
      a.heights.slice(i),
    ),
    coords: a.coords?.slice(i),
    times: a.times?.slice(i),
    leg: null,
    startKm: (a.startKm || 0) + (a.len * i) / n / 1000,
  };
  detach();
  route = remaining;
  preview();
  statusMsg("Section selected. Use Choose a section → Reset for the full course.");
};
if (!view) setupScout();
$("console").insertAdjacentHTML(
  "beforeend",
  '<section id="board" hidden><small id="boardTitle"></small><div id="boardRows"></div></section>',
);
let boardStamp = -1;
function updateBoard() {
  if (!raceState) {
    $("board").hidden = true;
    return;
  }
  $("board").hidden = false;
  if (boardStamp === Math.floor(elapsed * 3) && elapsed > 1) return;
  boardStamp = Math.floor(elapsed * 3);
  $("boardTitle").textContent = "Race order · " + raceState.level;
  const rows = $("boardRows");
  rows.replaceChildren();
  const all = [...raceState.field, { name: "You", w: power, d: dist, id: -1, color: 0xff713e }];
  all.sort((a, b) => b.d - a.d || (a.finish ?? Infinity) - (b.finish ?? Infinity));
  all.forEach((b, i) => {
    const row = add("div", rows, null, b.id === -1 ? "self" : "");
    add("strong", row, i + 1);
    const dot = add("i", row);
    dot.style.background = "#" + b.color.toString(16).padStart(6, "0");
    const cell = add("span", row, b.name);
    cell.title = b.role || "";
    add("span", row, b.id === -1 ? "" : b.finish ? "Finished" : b.action);
    add("b", row, b.finish ? "" : b.w + " W");
    add(
      "b",
      row,
      b.id === -1
        ? "—"
        : b.finish
          ? fmt(b.finish)
          : (b.d > dist ? "+" : "") + Math.round(b.d - dist) + " m",
    );
  });
}
