const native = window.Bike,
  clamp = (x, a, b) => Math.max(a, Math.min(x, b)),
  fmt = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
let route,
  plan,
  view = 0,
  inRide = false,
  running = false,
  connected = false,
  real = false,
  power = 0,
  cad = -1,
  lastData = -Infinity,
  elapsed = 0,
  dist = 0,
  energy = 0,
  offset = 0,
  last = 0,
  velocity = 0,
  nextSend = 0;
let testRoute = null,
  lastGoal = null,
  lastRPM = -Infinity,
  packetRate = 0,
  acknowledged = null;
function confirmed(w) {
  acknowledged = w;
}
function quick(m) {
  testRoute = { ...makeRoute("Quick test", "Coast", 3 * m, [0, 0, -0.03 * m, 0]), segment: m };
  startRide();
}
function metrics() {
  $("watts").textContent = typeof displayPower === "function" ? displayPower() : power;
  $("rpm").textContent =
    real && aux(1) !== null
      ? aux(1)
      : cad < 0 || (real && performance.now() - lastRPM > 3000)
        ? "–"
        : cad;
}
let historyList = JSON.parse(localStorage.getItem("rides") || "[]");
function statusMsg(s) {
  $("note").textContent = s;
}
function pairBike() {
  if (!native) return statusMsg("Use Android or a desktop browser with Web Bluetooth for pairing.");
  if (inRide) return;
  if (connected) native.disconnect();
  else native.connect();
}
function paired() {
  if (inRide) {
    native.disconnect();
    return;
  }
  connected = true;
  cad = -1;
  $("pair").textContent = "● KICKR";
  statusMsg("Connected. Pedal to check power. Tap Disconnect to return to demo mode.");
  buttons();
}
function lost() {
  if (native?.hasLan?.() && lanActive) native.localPower("", 0);
  if (inRide && real) pauseRide();
  connected = false;
  lastData = lastRPM = -Infinity;
  packetRate = 0;
  $("pair").textContent = "◇ Pair KICKR";
  buttons();
}
function reading(w, r, hz) {
  packetRate = hz || 0;
  if (w >= 0) {
    power = w;
    lastData = performance.now();
  }
  if (r >= 0) {
    cad = r;
    lastRPM = performance.now();
  }
  if (inRide && real) metrics();
  if (!inRide && connected)
    $("pair").textContent = "● " + power + " W · " + (cad < 0 ? "–" : cad) + " rpm";
}
function buttons() {
  document.body.classList.toggle("riding", inRide);
  if (!native?.riding) document.querySelector("header").hidden = inRide;
  $("testMode").textContent = connected
    ? "KICKR connected · Uses real ERG resistance."
    : "Demo only · Pair your KICKR for resistance.";
  if (native?.riding) {
    document.querySelector("header").hidden = true;
    native.riding(inRide);
  }
  $("start").textContent = connected
    ? free()
      ? "Start terrain ride →"
      : "Start ERG ride →"
    : "Start demo →";
  $("pair").disabled = inRide;
}
function makeRoute(name, type, len, heights) {
  let gain = 0;
  for (let i = 1; i < heights.length; i++) gain += Math.max(0, heights[i] - heights[i - 1]);
  return { name, type, len, heights, gain: Math.round(gain) };
}
function generate() {
  let text = $("wish")
    .value.toLowerCase()
    .replace(/(\d),(\d)/g, "$1.$2");
  const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  for (const [i, w] of words.entries()) text = text.replace(new RegExp("\\b" + w + "\\b", "g"), i);
  const val = (re) => +text.match(re)?.[1] || 0;
  const minutes = val(/([\d.]+)[ -]*(?:min|minute)/) + 60 * val(/([\d.]+)[ -]*(?:hr|hour)/);
  const flat = val(/(?:flat\s+(?:last |final )?|(?:last|final)\s+)([\d.]+)\s*km/);
  const distance = val(/([\d.]+)\s*(?:km|kilomet)/);
  const climbs = val(/(\d+)\s+(?:(?:hard|short|easy|challenging)\s+)?(?:climb|hill)/);
  const ascent = text.match(/(\d+)\s*m(?:\b|et)/)?.[1];
  const tail = /near the end|towards? the end|last half/.test(text);
  const type = /coast|sea|ocean|beach/.test(text)
    ? "Coast"
    : /forest|pine|wood/.test(text)
      ? "Forest"
      : "Mountains";
  let km = minutes ? minutes * 0.4 : distance,
    seed = Math.random() * 6;
  if (!(km >= 1 && km <= 300 && flat < km && climbs <= 60))
    return statusMsg("Choose 1–300 km or 3–750 minutes, and up to 60 climbs.");
  const build = () => {
    let room = (km - flat) * (tail ? 0.5 : 1),
      waves = climbs || Math.max(1, Math.round(room / (/rolling/.test(text) ? 3 : 7)));
    const gain =
      ascent !== undefined
        ? +ascent
        : Math.round(
            room *
              (/easy|gentle/.test(text)
                ? 6
                : /hill|mount|challeng|hard/.test(text)
                  ? 24
                  : /flat/.test(text) && !flat
                    ? 0
                    : 12),
          );
    const n = Math.round(km * 50);
    let points = Array.from({ length: n + 1 }, (_, i) => {
      let t = clamp(((i / n) * km - (km - flat - room)) / room, 0, 1) * waves;
      if (t >= waves) return 0;
      return (1 - Math.cos(t * 2 * Math.PI)) * (1 + 0.25 * Math.sin(Math.floor(t) * 3 + seed));
    });
    let total = points.reduce((v, h, i) => v + (i ? Math.max(0, h - points[i - 1]) : 0), 0);
    return makeRoute(
      { Coast: "Sunset coast", Forest: "Pine valley", Mountains: "High passes" }[type],
      type,
      km * 1000,
      points.map((y) => (y * gain) / (total || 1)),
    );
  };
  let candidate = build();
  if (minutes)
    for (let j = 0; j < 4; j++) {
      km = clamp((km * minutes * 60) / estimate(candidate, true), Math.max(flat + 0.5, 1), 300);
      candidate = build();
    }
  if (candidate.gain > (km - flat) * (tail ? 0.5 : 1) * 65 || climbs > (km - flat) * 3)
    return statusMsg("Choose fewer climbs or less ascent for this distance.");
  statusMsg("");
  setRoute(candidate);
}
function choose() {
  if (native) native.choose();
  else $("file").click();
}
$("file").onchange = async (e) => {
  let f = e.target.files[0];
  if (f) importGPX(await f.text());
  e.target.value = "";
};
function importGPX(xml) {
  try {
    if (xml.length > 8000000 || /<!DOCTYPE/i.test(xml)) throw Error();
    let doc = new DOMParser().parseFromString(xml, "application/xml");
    if (doc.querySelector("parsererror")) throw Error();
    let pts = doc.getElementsByTagNameNS("*", "trkpt");
    if (!pts.length) pts = doc.getElementsByTagNameNS("*", "rtept");
    let prev = null,
      len = 0,
      arr = [],
      missing = false;
    for (let p of pts) {
      let a = parseFloat(p.getAttribute("lat")),
        b = parseFloat(p.getAttribute("lon")),
        z = parseFloat(p.getElementsByTagNameNS("*", "ele")[0]?.textContent);
      if (!(Math.abs(a) <= 90 && Math.abs(b) <= 180)) throw Error();
      if (!Number.isFinite(z)) {
        missing = true;
        z = 0;
      }
      if (prev && prev.parent === p.parentNode) {
        let rad = Math.PI / 180;
        len +=
          12742000 *
          Math.asin(
            Math.min(
              1,
              Math.sqrt(
                Math.sin(((a - prev.a) * rad) / 2) ** 2 +
                  Math.cos(a * rad) * Math.cos(prev.a * rad) * Math.sin(((b - prev.b) * rad) / 2) ** 2,
              ),
            ),
          );
      }
      prev = { a, b, parent: p.parentNode };
      arr.push([len, z, a, b, Date.parse(p.getElementsByTagNameNS("*", "time")[0]?.textContent) / 1000]);
    }
    if (!(len > 50 && len <= 1000000)) throw Error();
    let n = Math.ceil(len / 20),
      j = 1,
      coords = [],
      times = [],
      heights = Array.from({ length: n + 1 }, (_, i) => {
        let x = (len * i) / n;
        while (j < arr.length - 1 && arr[j][0] < x) j++;
        let [l, y, a, b] = arr[j - 1],
          [r, z, c, d] = arr[j],
          t = (x - l) / (r - l || 1);
        coords.push([num(a + t * (c - a), 6), num(b + t * (d - b), 6)]);
        times.push(num(arr[j - 1][4] + t * (arr[j][4] - arr[j - 1][4]), 2));
        return missing ? 0 : y + (z - y) * t;
      });
    route = makeRoute(
      (doc.getElementsByTagNameNS("*", "name")[0]?.textContent || "GPX ride").slice(0, 32),
      "Mountains",
      len,
      heights.map((v, i) => ((heights[i - 1] ?? v) + 2 * v + (heights[i + 1] ?? v)) / 4),
    );
    if (
      times.every((v, i) => Number.isFinite(v) && (!i || v >= times[i - 1])) &&
      times[times.length - 1] > times[0]
    )
      route.times = times;
    route.coords = coords;
    route.origin = missing ? "GPX · missing elevation, flat" : "GPX · smoothed elevation";
    setRoute(route);
    statusMsg(
      missing ? "Missing elevations. Imported as flat." : "GPX loaded · smoothed elevation profile",
    );
  } catch {
    statusMsg("Choose a valid GPX track or route over 50 m and up to 1,000 km.");
  }
}
function workout(i) {
  let blocks =
    i === 0
      ? [
          [3, 0.6],
          [14, 0.85],
          [3, 0.6],
        ]
      : i === 1
        ? [
            [5, 0.6],
            ...Array(5)
              .fill([
                [2, 1.2],
                [2, 0.65],
              ])
              .flat(),
            [5, 0.55],
          ]
        : [
            [5, 0.65],
            [20, 1],
            [5, 0.6],
          ];
  let heights = [];
  for (let [m, f] of blocks) for (let j = 0; j < m * 60; j++) heights.push(f);
  plan = {
    name: ["Easy spin", "Five repeats", "Steady tempo"][i],
    type: "Forest",
    len: heights.length,
    heights,
    blocks,
  };
  if (view === 1) preview();
}
function tab(i) {
  view = i;
  if ($("today")) {
    $("today").hidden = i !== 4;
    if (i === 4) today();
    window.scrollTo(0, 0);
  }
  $("check").hidden = i !== 0;
  $("history").hidden = i !== 2;
  $("plan").hidden = i >= 2;
  $("work").hidden = i !== 1;
  $("rider").hidden = i !== 3;
  for (let id of ["library", "styleCard", "routeCard"]) $(id).hidden = i !== 0;
  if (i !== 0) $("prompt").hidden = true;
  document
    .querySelectorAll("nav button")
    .forEach((b, j) => (b.className = i === +(b.dataset.page ?? j) ? "on" : ""));
  $("heading").textContent = i ? "Train with purpose" : "Where to today?";
  if (i === 2) historyView();
  else if (i < 2) preview();
}
function base() {
  if (view === 1 && plan.custom) return rider.ftp;
  return clamp(Math.round(+$("base").value || 90), 50, 250);
}
$("base").onchange = () => {
  $("base").value = base();
  preview();
};
function stats(...pairs) {
  $("rideInfo").innerHTML = pairs
    .map(([l, v]) => "<div><small>" + l + "</small><b>" + v + "</b></div>")
    .join("");
}
function preview() {
  $("preview").prepend($("world"));
  let a = view ? plan : route;
  $("title").textContent = a.name;
  showScene(a, 0, 0);
  graph(a.heights, 0);
  window.setupScout?.();
  if (!view) window.paceReset?.();
  $("baseLabel").textContent = view ? "Reference power · W" : "Flat road target · W";
  $("baseRow").hidden = free() || !!(view && plan.custom);
  $("explain").textContent = free()
    ? "24 load steps · starts at neutral gear 12"
    : (view && plan.custom ? "FTP " + rider.ftp + " W · " : "") + "ERG range 50–" + rider.cap + " W";
  if (!view) {
    routeInfo();
    showBest();
    showClimbs(route);
  }
  if (view) {
    let w = plan.heights.map((f) => clamp(Math.round(base() * f), 50, rider.cap));
    stats(["Duration", fmt(plan.len)], ["Low", Math.min(...w) + " W"], ["High", Math.max(...w) + " W"]);
    $("steps").textContent = plan.blocks
      .map(([m, f]) => m + " min at " + clamp(Math.round(base() * f), 50, rider.cap) + " W")
      .join("  /  ");
  } else
    stats(
      ["Distance", +(route.len / 1000).toFixed(2) + " km"],
      ["Climbing", route.gain + " m"],
      ["Scenery", route.type],
    );
  if (typeof refreshSession === "function") refreshSession();
  buttons();
}
function startRide() {
  if (inRide) return;
  if (view > 1 || (testRoute && view !== 0)) tab(0);
  real = connected;
  if (
    !view &&
    !testRoute &&
    movieURL &&
    (!($("video").readyState > 0) ||
      !(
        +$("inTime").value >= 0 &&
        +$("outTime").value > +$("inTime").value &&
        +$("outTime").value <= $("video").duration + 0.01
      ))
  )
    return statusMsg("Check video start and end times or clear video.");
  if (real && free() && !native?.slope)
    return statusMsg("Install the Android update to use terrain control.");
  if (real && performance.now() - lastData > 4000) {
    testRoute = null;
    window.scrollTo(0, 0);
    return statusMsg("Pedal until the KICKR shows live watts, then start.");
  }
  $("controls").hidden = !!testRoute;
  $("gradient").hidden = !!view;
  $("title").textContent = (testRoute || (view ? plan : route)).name;
  $("feedback").hidden = !real;
  $("ack").textContent = "Requesting control…";
  window.stopScout?.();
  inRide = true;
  elapsed = dist = energy = offset = velocity = 0;
  $("home").hidden = true;
  $("live").hidden = false;
  $("place").append($("world"));
  buttons();
  clickPage = 0;
  toolbar();
  recordStart();
  startExtras();
  setupDirector();
  window.scrollTo(0, 0);
  resume();
}
function resume() {
  if (real && (!connected || performance.now() - lastData > 4000))
    return statusMsg("Fresh power required. If disconnected, end this ride and pair again.");
  statusMsg("");
  lastGoal = acknowledged = null;
  running = true;
  lastFrame = 0;
  soundStart();
  last = performance.now();
  nextSend = 0;
  $("pause").textContent = "Pause";
  native?.awake(true);
  tick();
}
function pauseRide() {
  if (!running) return;
  clearClickCommand();
  running = false;
  if (windLevel) windLevel.gain.value = 0;
  $("video").pause();
  $("ack").textContent = "Paused";
  $("pause").textContent = "Resume";
  native?.awake(false);
  if (real) native.resetTrainer();
}
function back() {
  if (document.getElementById("designer")?.open) return designer.close();
  if (document.getElementById("cinema")?.open) return closeReplay();
  if (inRide) pauseRide();
  else native?.minimize();
}
function adjust(n) {
  offset = clamp(offset + n, -100, 100);
  nextSend = 0;
  render(0);
}
function render(dt) {
  const a = testRoute || (view ? plan : route),
    progress = clamp((view ? elapsed : dist) / a.len, 0, 1),
    i = testRoute
      ? Math.min(2, Math.floor(dist / a.segment))
      : view
        ? Math.min(a.len - 1, Math.floor(elapsed))
        : Math.floor(progress * (a.heights.length - 1));
  let grade = view ? 0 : num(testRoute ? gradeAt(a, i) : Engine.grade(a, dist), 2);
  let load = Engine.load(grade, gear, rider.difficulty);
  let goal = free()
    ? 2000 + load
    : testRoute
      ? [70, 52, 88][i]
      : clamp(Math.round((view ? base() * a.heights[i] : base() + grade * 6) + offset), 50, rider.cap);
  if (!real) {
    power = Math.round(
      (free() ? clamp(0.65 * rider.ftp + load * 0.055, 45, 400) : goal) + Math.sin(elapsed) * 3,
    );
    cad = Math.round(rider.cadence + 4 * Math.cos(elapsed / 3));
  }
  if (real && running) {
    let now = performance.now();
    if (now >= nextSend || (goal !== lastGoal && (testRoute || now >= nextSend - 750))) {
      if (goal !== lastGoal && acknowledged !== goal) acknowledged = null;
      if (free()) native.slope(load);
      else native.target(goal);
      lastGoal = goal;
      nextSend = now + 1000;
    }
    const label = free() ? num(load / 100, 2) + "%" : goal + " W";
    $("ack").textContent = acknowledged === goal ? "✓ " + label + " accepted" : "Waiting for " + label;
    $("rate").textContent = packetRate
      ? packetRate.toFixed(1) + " Hz · " + Math.round(now - lastData) + " ms old"
      : "Measuring…";
  }
  if (dt) {
    updateGhost();
    motion(dt, grade);
    const before = dist;
    dist += velocity * dt;
    if (!view) dist = Math.min(dist, a.len);
    guideStep(before, dt);
    energy += power * dt;
    record(dt, grade);
  }
  $("timer").textContent = fmt(elapsed);
  metrics();
  $("target").textContent = free() ? gear : goal;
  $("trim").textContent = free()
    ? num(load / 100, 2) + "% load"
    : (offset > 0 ? "+" : "") + offset + " W trim";
  $("details").textContent = guidance(a, progress);
  if (!view) $("gradient").textContent = (grade > 0 ? "+" : "") + grade.toFixed(1) + "%";
  if (testRoute) {
    $("title").textContent = i + 1 + "/3 · " + ["Flat", "Descent", "Climb"][i];
    $("details").textContent =
      Math.max(0, Math.ceil((i + 1) * a.segment - dist)) + " m to " + ["descent", "climb", "finish"][i];
  }
  stats(
    testRoute
      ? ["Metres", Math.min(a.len, Math.floor(dist)) + " / " + a.len]
      : ["Virtual km", (dist / 1000).toFixed(2)],
    ["km/h", (velocity * 3.6).toFixed(1)],
    view
      ? ["Progress", Math.floor(progress * 100) + "%"]
      : testRoute
        ? ["Next", ["−3%", "+3%", "Finish"][i]]
        : [
            "Remaining",
            a.len - dist >= 1000
              ? num((a.len - dist) / 1000, 1) + " km"
              : Math.ceil(Math.max(0, a.len - dist)) + " m",
          ],
  );
  showScene(a, view ? dist % a.len : Math.min(dist, a.len), grade);
  graph(a.heights, progress);
  clickOverlay();
  liveExtras();
  gapClock();
}
function tick() {
  if (!running) return;
  let now = performance.now(),
    dt = Math.min(1, (now - last) / 1000);
  last = now;
  if (real && now - lastData > 4500) {
    pauseRide();
    return statusMsg("Power signal lost. Reset requested.");
  }
  elapsed += dt;
  render(dt);
  if (view ? elapsed >= plan.len : dist >= (testRoute || route).len) finish(false);
}
function finish(discard) {
  pauseRide();
  if (!discard) saveSummary();
  else {
    samples("delete", "course-" + started).catch(() => {});
    samples("delete", "draft").catch(() => {});
  }
  testRoute = null;
  $("gradient").hidden = true;
  inRide = false;
  clickOverlay();
  $("home").hidden = false;
  $("live").hidden = true;
  buttons();
  tab(discard ? view : 2);
  restoreDemo();
  window.scrollTo(0, 0);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseRide();
});
workout(1);
generate();
initStudio();
recover().catch(() => {});
setInterval(tick, 100);
