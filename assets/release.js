// Local-first home page, training library and ride controls.
const nav = document.querySelector("nav");
nav.querySelectorAll("button").forEach((b, i) => {
  b.dataset.page = i;
  b.textContent = ["Ride", "Train", "Log", "Rider"][i];
});
const homeButton = add("button", nav, "Today");
homeButton.dataset.page = 4;
homeButton.onclick = () => tab(4);
nav.insertAdjacentHTML(
  "afterend",
  `<div id="today" hidden>
<div id="todayTitle"><small id="calendarDate" class=kicker></small><h1 id="welcome"></h1></div>
<div>
<section id="hero"><small>Route spotlight</small><h2 id="heroName"></h2><p id="heroStats"></p><button onclick="featureRide()">Explore ride ↗</button></section>
<div class=three><button onclick="builder()">Create ride</button><button onclick="tab(0);choose()">Import GPX</button><button onclick="tab(1)">Train now</button></div>
<section><small class="kicker" style="margin:0">Training desk</small><h2 id="recName"></h2><p id="recWhy"></p><button class="dark widebutton" id="review">Review session →</button>
<details><summary>Eight-week training plan</summary><div class=fields><label>Focus<select id="focus"><option value="base">Endurance</option><option value="climb">Climbing</option><option value="speed">Speed</option></select></label>
<label>Sessions / week<select id="sessions"><option>2</option><option selected>3</option><option>4</option><option>5</option></select></label></div>
<p id="planNotes"></p><button class="widebutton" id="planStart" onclick="newPlan()">Start plan</button><div id="agenda"></div></details></section>
<section><h2>Explore the peninsula</h2><p id="expedition"></p><progress id="trip" max="100"></progress><button class="widebutton" id="nextLeg" onclick="leg()">Ride next section</button></section>
</div>
<div>
<section id="week"><div class=row><h2>Last 7 days</h2><small id="count"></small></div><div class=row id="weekStats"></div><div id="weekBars"></div><small id="weekProgress"></small><progress id="goalBar"></progress></section>
<section><h2>Milestones</h2><div id="badges" class="tags"></div><p id="career"></p><details><summary>Weekly target</summary><label>Kilometres<input type="number" id="weekGoal" min="1" max="2000" step="1" onchange="changeGoal()"></label></details></section>
<section><h2>Bike check</h2><p id="hardware"></p><div class="row"><button class="wide" id="testShortcut" onclick="tab(0);$('check').querySelector('details').open=true;$('check').scrollIntoView()">Quick test</button><button class=wide onclick="tab(3)">Rider setup</button></div>
<details><summary>Connection diagnostics</summary><p id="diag"></p></details></section>
</div></div>`,
);
$("work").insertAdjacentHTML(
  "afterbegin",
  `<div id="lab"><h2>Training library</h2><select id="routine" aria-label="Workout library"></select><div class=row><button class=dark onclick="pickSession(+$('routine').value)">Preview workout</button><button onclick="$('zwo').click()">Import ZWO</button></div><input type=file hidden id=zwo accept=".zwo,.xml">
<details><summary>Describe a workout</summary><p>Separate blocks with commas. Use watts or % FTP. “With” adds recovery after every repetition.</p><textarea id=brief rows=4 maxlength=1000 aria-label="Workout instructions">5 min at 55%, 4 x 2 min at 90% with 1 min at 50%, 3 min at 50%</textarea><button class="widebutton" onclick="composeSession()">Build preview</button><p id=briefError role=status></p></details>
<details><summary>FTP assessments</summary><p>Optional self-paced 20 minute segment after a 10 minute warm-up, or a progressive ERG ramp. These are estimates. Use the screen to stop at any time. No FTP change is automatic.</p><div class=row><button onclick="assessment(false)">20 minute</button><button onclick="assessment(true)">Ramp</button></div></details>
<p id="sessionNote"></p><small>Classic sessions</small></div>`,
);
$("work").querySelector(":scope > h2").hidden = true;
$("styleCard").insertAdjacentHTML(
  "beforeend",
  `<details id="courseTools"><summary>Scenery &amp; pace partner</summary>
<div class=row><label>Light<select id="light"><option value="gold">Golden hour</option><option value="day">Midday</option><option value="blue">Blue hour</option></select></label>
<label>Weather<select id="weather"><option value="clear">Clear</option><option value="mist">Mist</option><option value="rain">Rain</option></select></label></div>
<div class=row><label>View<select id="camera"><option value="chase">Chase</option><option value="eyes">First person</option><option value="high">High chase</option></select></label>
<label>Partner · W<input type=number min=40 max=500 step=5 id="paceW"></label></div>
<label><input type=checkbox id="pacer"> Ride with a pace partner</label>
<label><input type=checkbox id="sound"> Wind and interval tones</label><p>For 3D routes. Following within 12 m reduces simulated air resistance. Camera and sound also work in training.</p></details>`,
);
$("console").insertAdjacentHTML(
  "afterbegin",
  `<div id="rideStrip"><span id="pulse">♥ –</span><span id="ratio"></span><button onclick="markLap()">Lap</button><button id="camButton" onclick="cycleCamera()">Camera</button></div><div id=rideInsight hidden></div>`,
);
$("world").insertAdjacentHTML(
  "beforeend",
  '<canvas id="mini" width="190" height="160" hidden></canvas><div id="lapFlash" hidden></div>',
);
$("clickPanel").insertAdjacentHTML(
  "afterend",
  `<details id="sensorHub" hidden><summary>Sensors <span id="sensorCount">Pair a sensor</span></summary>
<p>Wake a sensor and select it by name. Heart rate and cadence are recorded. A separate power meter is for comparison. KICKR power controls the ride.</p>
<div class=row><button onclick="sensorToggle(0)">Heart rate</button><button onclick="sensorToggle(1)">Cadence</button><button onclick="sensorToggle(2)">Power</button></div>
<p id=sensor0></p><p id=sensor1></p><p id=sensor2></p><p>Tap a connected sensor type again to disconnect.</p></details>`,
);
$("styleCard").insertAdjacentHTML(
  "afterbegin",
  `<div id="raceSetup">
<label>Ride format<select id="opposition"><option value="off">Free ride</option><option value="social">Social race · easy field</option><option value="club">Club race · steady field</option><option value="race">Challenge · strong field</option><option value="elite">Elite · very strong field</option></select></label>
<p id="raceHint" hidden>Eight simulated rivals scaled to your FTP. Attacks, drafting and a finishing sprint replace the pace partner. Resistance follows the mode below.</p></div>`,
);
let raceState = null;
const config = {
  opposition: "off",
  light: "gold",
  weather: "clear",
  camera: "chase",
  paceW: 130,
  pacer: true,
  sound: false,
  ...JSON.parse(localStorage.getItem("sceneConfig") || "{}"),
};
let schedule = JSON.parse(localStorage.getItem("trainingPlan") || "null");
let weekGoal = +localStorage.getItem("weekGoal") || 100;
let odometer = 0,
  paceSpeed = 0,
  drafting = 0,
  lapList = [],
  lapTime = 0,
  lapMeters = 0,
  lapJoules = 0,
  lapTimer,
  tracePoints = [],
  lastSegment = -1;
let sensorValues = [0, 0, 0],
  sensorTimes = [-Infinity, -Infinity, -Infinity],
  sensorNames = ["", "", ""],
  sensorOn = [false, false, false];
let routeLibrary = [
  ["Saltwater loop", "Coast", 18, 175],
  ["Cedar switchbacks", "Forest", 32, 545],
  ["The high pass", "Mountains", 46, 1220],
  ["Harbour sprint", "Coast", 5, 28],
  ["Woodland recovery", "Forest", 12, 56],
];
function localRoute([name, type, km, gain], seed) {
  const pts = Array.from({ length: km * 50 + 1 }, (_, i) => {
    const t = i / (km * 50),
      u = t * Math.PI;
    return (
      Math.sin(u) ** 2 * (1.8 + 0.55 * Math.sin(8 * u + seed) + 0.3 * Math.cos(15 * u + seed * 3)) +
      0.16 * (1 - Math.cos(u * 12))
    );
  });
  const total = pts.reduce((n, h, i) => n + Math.max(0, h - (pts[i - 1] ?? h)), 0);
  return {
    ...makeRoute(
      name,
      type,
      km * 1000,
      pts.map((h) => (h * gain) / total),
    ),
    key: "stock" + seed,
    stock: true,
  };
}
function featured() {
  return book.find((x) => x.key === "personal") || book.find((x) => x.stock) || route;
}
function featureRide() {
  loadRoute(featured().key);
  window.scrollTo(0, 0);
}
function builder() {
  tab(0);
  $("prompt").hidden = false;
  $("wish").focus();
  $("prompt").scrollIntoView({ block: "center" });
}
function changeGoal() {
  weekGoal = clamp(Math.round(+$("weekGoal").value || 100), 1, 2000);
  localStorage.setItem("weekGoal", String(weekGoal));
  today();
}
function hardware() {
  if ($("demoField")) $("demoField").hidden = connected;
  const states = [
    connected ? "KICKR connected" : "Demo available",
    native?.controllers ? clickOnline.filter(Boolean).length + " of 2 Clicks" : "",
    native?.sensor ? sensorOn.filter(Boolean).length + " sensors" : "",
  ];
  $("hardware").textContent = states.filter(Boolean).join(" · ");
  $("diag").textContent = connected
    ? "FTMS · " +
      power +
      " W · " +
      (cad >= 0 ? cad : "–") +
      " rpm · " +
      packetRate.toFixed(1) +
      " Hz · " +
      (isFinite(lastData)
        ? Math.round(performance.now() - lastData) + " ms since power"
        : "waiting for power")
    : "No trainer connected. Pair the KICKR to see the packet rate.";
}
function newPlan() {
  schedule = { goal: $("focus").value, days: +$("sessions").value, start: Date.now() };
  localStorage.setItem("trainingPlan", JSON.stringify(schedule));
  today();
}
function today() {
  const now = new Date(),
    r = Engine.report(historyList);
  $("calendarDate").textContent = now.toLocaleDateString("en-ZA", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  $("welcome").textContent = rider.name === "Rider" ? "Ready to ride?" : "Welcome, " + rider.name;
  let a = featured();
  $("heroName").textContent = a.name.split(" · ")[0];
  $("heroStats").textContent =
    num(a.len / 1000, 1) + " km  /  " + a.gain.toLocaleString("en-US") + " m ↑";
  $("count").textContent = r.days.slice(-7).filter((d) => d.sec > 0).length + " active days";
  cells($("weekStats"), [
    ["Distance", num(r.km, 1) + " km"],
    ["Time", timeText(r.sec)],
    ["Ascent", r.m + " m"],
  ]);
  $("weekBars").replaceChildren();
  let days = r.days.slice(-7),
    max = Math.max(1, ...days.map((x) => x.km));
  days.forEach((d, i) => {
    let day = new Date(now);
    day.setDate(day.getDate() + i - 6);
    let bar = add("div", $("weekBars"));
    let stripe = add("i", bar);
    if (!d.km) stripe.className = "blank";
    stripe.style.height = Math.round((46 * d.km) / max) + "px";
    add("span", bar, day.toLocaleDateString("en", { weekday: "short" }));
    bar.title = num(d.km, 1) + " km";
  });
  $("weekGoal").value = weekGoal;
  $("weekProgress").textContent =
    num(r.km, 1) + " / " + weekGoal + " km · " + Math.round(r.load) + " load points";
  $("goalBar").max = weekGoal;
  $("goalBar").value = r.km;
  $("badges").replaceChildren();
  for (const [label, yes] of [
    ["First ride", r.count > 0],
    ["50 km ride", r.longest >= 50],
    ["Century", r.longest >= 100],
    ["1,000 m ↑", r.up >= 1000],
    ["Everest · 8,848 m", r.up >= 8848],
    ["Weekly goal", r.km >= weekGoal],
  ]) {
    add("span", $("badges"), (yes ? "✓ " : "○ ") + label, yes ? "earned" : "");
  }
  $("career").textContent =
    r.count + " KICKR rides · " + num(r.total, 1) + " km · " + r.up + " m up. Demos are excluded.";
  let next = null;
  $("agenda").replaceChildren();
  if (schedule) {
    $("focus").value = schedule.goal;
    $("sessions").value = schedule.days;
    $("planStart").textContent = "Restart from today";
    const since = Engine.daysAgo(schedule.start, now);
    $("planNotes").textContent =
      since < 56
        ? "Week " + (1 + Math.floor(since / 7)) + " of 8 · lighter weeks 4 and 8."
        : "Plan complete. Choose a new focus to continue.";
    let week = -1;
    for (let entry of Engine.calendar(schedule.goal, schedule.days)) {
      const date = new Date(schedule.start);
      date.setDate(date.getDate() + entry.day);
      const key = schedule.start + "-" + entry.day;
      const done = historyList.some((x) => x.mode === "KICKR" && x.scheduled === key && x.complete);
      if (!done && entry.day >= since && !next) next = { ...entry, key };
      if (week !== Math.floor(entry.day / 7)) {
        week = Math.floor(entry.day / 7);
        add("h3", $("agenda"), "Week " + (week + 1));
      }
      const row = add("article", $("agenda"), null, done ? "done" : "");
      let desc = add("div", row);
      add(
        "small",
        desc,
        date.toLocaleDateString("en", { day: "numeric", month: "short", weekday: "short" }),
      );
      add("b", desc, Engine.workouts[entry.id][0]);
      add("button", row, done ? "✓ Done" : "Preview").onclick = () =>
        pickSession(entry.id, entry.scale, key);
    }
  } else
    $("planNotes").textContent = "Build a local schedule starting today. Adjust or skip any session.";
  const easy = r.recent > 100 || (r.previous > 20 && r.load > r.previous * 1.35);
  const id = easy ? 0 : (next?.id ?? (r.count ? 1 : 8));
  let rec = Engine.routine(id, easy ? 1 : next?.scale || 1);
  $("recName").textContent = rec.name + " · " + Math.round(rec.len / 60) + " min";
  $("recWhy").textContent = easy
    ? "Recent load is high relative to this plan. Here is an easy option."
    : next
      ? "Next scheduled session. Review the steps and cap before riding."
      : r.count
        ? "A steady endurance session based on your saved FTP."
        : "Try a short cadence session. Set your FTP under Rider first.";
  $("review").onclick = () => pickSession(id, easy ? 1 : next?.scale || 1, easy ? null : next?.key);
  let pos = legPosition(a);
  $("trip").value = (100 * pos) / a.len;
  $("trip").parentElement.querySelector("h2").textContent = a.cape
    ? "Cape Town in stages"
    : "Ride in stages";
  $("expedition").textContent =
    num(pos / 1000, 1) + " of " + num(a.len / 1000, 1) + " km completed · " + a.name;
  $("nextLeg").textContent =
    pos >= a.len
      ? "Review full route"
      : "Preview next " + num(Math.min(15000, a.len - pos) / 1000, 1) + " km";
  hardware();
}
function legPosition(a) {
  let pos = 0;
  for (const r of historyList.slice().reverse())
    if (r.mode === "KICKR" && r.complete && r.leg?.id === routeId(a) && Math.abs(r.leg.from - pos) < 1)
      pos = r.leg.to;
  return pos;
}
function leg() {
  let a = featured(),
    pos = legPosition(a);
  featureRide();
  if (pos >= a.len) return;
  let end = Math.min(a.len, pos + 15000);
  if (end < a.len && a.len - end < 100) end = a.len;
  $("begin").value = pos / 1000;
  $("end").value = end / 1000;
  cut();
  if (route !== a) route.leg = { id: routeId(a), from: pos, to: end };
}
function pickSession(id, scale = 1, key = null) {
  plan = Engine.routine(id, scale);
  plan.scheduled = key;
  $("routine").value = id;
  tab(1);
  window.scrollTo(0, 0);
}
function composeSession() {
  try {
    plan = Engine.describe($("brief").value, rider.ftp);
    $("briefError").textContent = "";
    tab(1);
    $("sessionNote").scrollIntoView({ block: "center" });
  } catch (err) {
    $("briefError").textContent = err.message;
  }
}
function assessment(ramp) {
  if (ramp) {
    const first = Math.max(50, Math.round((0.45 * rider.ftp) / 10) * 10),
      steps = [[300, first / rider.ftp]];
    for (let w = first + 15; w <= Math.min(rider.cap, rider.ftp * 2.5); w += 15)
      steps.push([60, w / rider.ftp]);
    if (steps.length < 3)
      return statusMsg("Your ERG cap leaves too few ramp steps. Use another session.");
    plan = Engine.compile(
      "Progressive ramp",
      steps,
      "Ramp · 15 W per minute. Stop and save to see the highest one-minute result.",
    );
    plan.assessment = "ramp";
  } else {
    plan = Engine.routine(9);
    plan.name = "20 minute assessment";
    plan.assessment = "twenty";
    plan.kind = "Self-paced terrain · 10 min warm-up, 20 min timed segment, 5 min cooldown. No ERG cap.";
  }
  tab(1);
}
function parseZwo(xml) {
  if (xml.length > 1000000 || /<!DOCTYPE/i.test(xml)) throw Error("Choose a ZWO under 1 MB.");
  let doc = new DOMParser().parseFromString(xml, "application/xml");
  let work = doc.querySelector("workout");
  if (!work || doc.querySelector("parsererror")) throw Error("Invalid workout XML.");
  const segments = [];
  for (let node of work.children) {
    const get = (key) => Number(node.getAttribute(key)),
      duration = get("Duration"),
      rpm = get("Cadence") || undefined;
    switch (node.localName) {
      case "SteadyState":
        segments.push([duration, get("Power"), get("Power"), rpm]);
        break;
      case "Ramp":
      case "Warmup":
      case "Cooldown":
        segments.push([duration, get("PowerLow"), get("PowerHigh"), rpm]);
        break;
      case "IntervalsT":
        const reps = get("Repeat");
        if (!Number.isInteger(reps) || reps < 1 || reps > 200) throw Error("Invalid interval count.");
        for (let i = 0; i < reps; i++)
          segments.push(
            [get("OnDuration"), get("OnPower"), get("OnPower"), rpm],
            [get("OffDuration"), get("OffPower"), get("OffPower"), get("CadenceRest") || undefined],
          );
        break;
      case "textevent":
        break;
      default:
        throw Error("Unsupported ZWO block: " + node.localName);
    }
    if (segments.length > 600) throw Error("Too many steps.");
  }
  return Engine.compile(doc.querySelector("name")?.textContent || "Imported workout", segments, "ZWO");
}
$("zwo").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    if (f.size > 1000000) throw Error("Choose a ZWO under 1 MB.");
    plan = parseZwo(await f.text());
    tab(1);
    statusMsg("ZWO imported. Check the preview.");
  } catch (err) {
    statusMsg(err.message);
    window.scrollTo(0, 0);
  }
  e.target.value = "";
};

function refreshSession() {
  if (view !== 1) return;
  $("sessionNote").textContent =
    plan.name +
    " · " +
    (plan.kind || "Classic") +
    (plan.assessment === "twenty"
      ? ""
      : plan.heights.some((f) => base() * f > rider.cap)
        ? " · Some targets limited by your ERG cap."
        : "");
  if (plan.ends)
    $("steps").textContent = plan.blocks
      .map(
        ([m, f, b, c]) =>
          fmt(Math.round(m * 60)) +
          " at " +
          Math.round(100 * f) +
          (f === b ? "" : "–" + Math.round(100 * b)) +
          "%" +
          (c ? " / " + c + " rpm" : ""),
      )
      .join("  ·  ");
  if (plan.assessment === "twenty") {
    $("explain").textContent = "Self-paced. Use the gear buttons to change resistance.";
    stats(["Duration", "35:00"], ["Timed", "20:00"], ["Mode", "Terrain"]);
  }
}
function sensorToggle(i) {
  native.sensor(i, !sensorOn[i]);
}
function sensorState(i, label, on) {
  sensorNames[i] = label;
  sensorOn[i] = on;
  if (!on) sensorTimes[i] = -Infinity;
  sensorInfo();
}
function sensorValue(i, value) {
  sensorValues[i] = value;
  sensorTimes[i] = performance.now();
  sensorInfo();
}
function aux(i) {
  return performance.now() - sensorTimes[i] < (i === 1 ? 3500 : 5000) ? sensorValues[i] : null;
}
function sensorInfo() {
  let units = ["bpm", "rpm", "W"];
  for (let i = 0; i < 3; i++)
    $("sensor" + i).textContent =
      sensorNames[i] + (aux(i) !== null ? " · " + aux(i) + " " + units[i] : "");
  const count = sensorOn.filter(Boolean).length;
  $("sensorCount").textContent = count ? count + " connected" : "Pair a sensor";
}
function rpmNow() {
  return real ? (aux(1) ?? (performance.now() - lastRPM > 3000 ? 0 : Math.max(0, cad))) : cad;
}
function heart() {
  return real ? aux(0) : null;
}
let audioCtx, windLevel;
function soundStart() {
  if (!config.sound || !window.AudioContext) return;
  try {
    if (!audioCtx) {
      audioCtx = new AudioContext();
      let noise = audioCtx.createBuffer(1, audioCtx.sampleRate * 2, audioCtx.sampleRate),
        arr = noise.getChannelData(0);
      for (let i = 0; i < arr.length; i++) arr[i] = Math.random() * 2 - 1;
      let source = audioCtx.createBufferSource(),
        filter = audioCtx.createBiquadFilter();
      source.buffer = noise;
      source.loop = true;
      filter.frequency.value = 580;
      windLevel = audioCtx.createGain();
      windLevel.gain.value = 0;
      source.connect(filter).connect(windLevel).connect(audioCtx.destination);
      source.start();
    }
    audioCtx.resume().catch(() => {});
  } catch {}
}
function chime() {
  if (!audioCtx || !config.sound) return;
  const t = audioCtx.currentTime;
  let osc = audioCtx.createOscillator(),
    level = audioCtx.createGain();
  osc.frequency.value = 690;
  level.gain.value = 0.05;
  level.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  osc.connect(level).connect(audioCtx.destination);
  osc.start();
  osc.stop(t + 0.32);
}
function startExtras() {
  raceState = !view && !testRoute ? Race.start(route, rider, config.opposition) : null;
  lapList = [];
  lapTime = lapMeters = lapJoules = 0;
  lastSegment = -1;
  clearTimeout(lapTimer);
  $("lapFlash").hidden = true;
  odometer = 7;
  paceSpeed = 0;
  drafting = 0;
  $("camButton").hidden =
    rider.graphics === "lite" || rendererError || !!(movieURL && !view && !testRoute);
  $("mini").hidden = !!view || !!testRoute || !route.coords;
  $("rideInsight").hidden = true;
  if (!$("mini").hidden) {
    const cos = Math.cos((route.coords[0][0] * Math.PI) / 180);
    tracePoints = route.coords.map(([lat, lon]) => [lon * 111195 * cos, -lat * 111195]);
  }
}
function currentLap() {
  return {
    sec: Math.max(0, elapsed - lapTime),
    m: Math.round(dist - lapMeters),
    avg: Math.round((energy - lapJoules) / Math.max(0.1, elapsed - lapTime)),
  };
}
function markLap() {
  if (!running || elapsed - lapTime < 1) return;
  const split = currentLap();
  lapList.push(split);
  lapTime = elapsed;
  lapMeters = dist;
  lapJoules = energy;
  $("lapFlash").hidden = false;
  $("lapFlash").textContent =
    "Lap " + lapList.length + " · " + fmt(split.sec) + " · " + split.avg + " W";
  clearTimeout(lapTimer);
  lapTimer = setTimeout(() => ($("lapFlash").hidden = true), 3200);
  chime();
}
function drawMini() {
  if ($("mini").hidden || tracePoints.length < 2) return;
  const ctx = $("mini").getContext("2d"),
    n = tracePoints.length - 1;
  let i = Math.min(n, Math.floor((dist / route.len) * n)),
    center = tracePoints[i];
  ctx.clearRect(0, 0, 190, 160);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let dir of [-1, 1]) {
    ctx.strokeStyle = dir === 1 ? "#ffe6ab" : "#8ba69d";
    ctx.lineWidth = 8;
    ctx.beginPath();
    for (let j = i; j >= 0 && j <= n && Math.abs(i - j) < 90; j += dir) {
      let p = tracePoints[j];
      ctx.lineTo(95 + (p[0] - center[0]) * 0.21, 80 + (p[1] - center[1]) * 0.21);
    }
    ctx.stroke();
  }
  ctx.fillStyle = "white";
  ctx.font = "bold 18px Arial";
  ctx.fillText("N", 9, 21);
  ctx.beginPath();
  ctx.arc(95, 80, 13, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#ff713c";
  ctx.beginPath();
  ctx.arc(95, 80, 9, 0, 7);
  ctx.fill();
}
function cycleCamera() {
  const modes = ["chase", "eyes", "high"];
  config.camera = modes[(modes.indexOf(config.camera) + 1) % 3];
  $("camera").value = config.camera;
  localStorage.setItem("sceneConfig", JSON.stringify(config));
  if (inRide && !running) render(0);
}
function partner() {
  return (
    !(inRide && raceState) &&
    config.pacer &&
    !view &&
    !testRoute &&
    !movieURL &&
    rider.graphics !== "lite" &&
    !rendererError
  );
}
function sceneState(lead = 0) {
  const time = elapsed + lead,
    distance = dist + velocity * lead;
  const i = Math.floor(time),
    ghost = inRide && ghostRows?.[i];
  const next = ghost && (ghostRows[i + 1] || ghost);
  return {
    ...config,
    live: inRide,
    kit: rider.kit,
    ghost: ghost && { d: ghost[1] + (next[1] - ghost[1]) * (time - i), rpm: ghost[3], v: ghost[4] },
    peers: inRide ? Race.visible(raceState, distance, lead) : [],
    partner: inRide && partner(),
    gap: odometer + paceSpeed * lead - distance,
    rpm: inRide ? rpmNow() : 0,
    paceRPM: paceSpeed * 11,
    seconds: time,
    speed: velocity,
  };
}
function motion(dt, grade) {
  if (raceState) drafting = Race.step(raceState, dt, dist);
  else if (partner()) {
    let g = Engine.grade(route, Math.min(route.len, odometer));
    paceSpeed = Engine.speed(paceSpeed, config.paceW, g, dt, {
      ...rider,
      weight: 74,
      bike: 9,
      height: 178,
    });
    odometer += paceSpeed * dt;
    drafting = odometer >= route.len ? 0 : Engine.draft(odometer - dist);
  } else drafting = 0;
  velocity = Engine.speed(velocity, power, grade, dt, rider, drafting);
}
function liveExtras() {
  window.updateBoard?.();
  $("pulse").textContent = "♥ " + (heart() || "–");
  $("ratio").textContent = num(power / rider.weight, 2) + " W/kg";
  let text = "";
  if (partner() && odometer < route.len) {
    let gap = Math.round(odometer - dist);
    text =
      drafting > 0
        ? "Draft · " + Math.round(drafting * 100) + "% less air drag"
        : "Partner " + Math.abs(gap) + " m " + (gap < 0 ? "behind" : "ahead");
  }
  if (raceState) {
    Race.split(raceState, dist);
    const place = Race.rank(raceState, dist);
    const next = raceState.field.filter((b) => b.d > dist).sort((a, b) => a.d - b.d)[0];
    const event = raceState.field.find((b) => !b.finish && b.action === "Attack");
    text =
      "P" +
      place +
      " / 9 · " +
      (event
        ? event.name + " attacks"
        : next
          ? next.name + " +" + Math.round(next.d - dist) + " m"
          : "Leading");
    if (drafting > 0.01) text += " · Draft " + Math.round(drafting * 100) + "%";
  }
  if (view && plan.ends) {
    let k = plan.ends.findIndex((t) => t > elapsed);
    if (k !== lastSegment) {
      if (lastSegment >= 0) chime();
      lastSegment = k;
    }
    const cadence = plan.blocks[k]?.[3];
    if (cadence) text = "Cadence goal · " + cadence + " rpm";
    if (plan.assessment === "twenty")
      text = elapsed < 600 ? "Warm up" : elapsed < 1800 ? "Timed effort" : "Cool down";
  }
  if (real && aux(2) !== null) text += (text ? " · " : "") + "Meter " + aux(2) + " W";
  $("rideInsight").hidden = !text;
  $("rideInsight").textContent = text;
  if (windLevel) windLevel.gain.value = config.sound && running ? Math.min(0.14, velocity * 0.007) : 0;
  drawMini();
}
function enrich(s) {
  const analysis = Engine.metrics(records, rider.ftp, elapsed),
    laps = lapList.slice();
  if (laps.length && elapsed - lapTime > 1) laps.push(currentLap());
  let result = null;
  if (real && view && plan.assessment === "twenty" && elapsed >= 1800 && records.length >= 1800) {
    result = Math.round((records.slice(600, 1800).reduce((v, x) => v + x[2], 0) * 0.95) / 1200);
  }
  if (
    real &&
    view &&
    plan.assessment === "ramp" &&
    elapsed >= 420 &&
    analysis.best[60] &&
    !offset &&
    elapsed < plan.len
  )
    result = Math.round(analysis.best[60] * 0.75);
  return {
    ...s,
    analysis,
    laps,
    ...directorResult(),
    race: Race.results(raceState, dist),
    ftpEstimate: result,
    scheduled: view ? plan.scheduled : null,
    leg: !view && !testRoute ? route.leg : null,
  };
}
function statsHistory(el, card, r) {
  const a = r.analysis;
  if (!a) return;
  showSectors(card, r);
  if (r.race) {
    const info = add("details", card);
    const result = r.race;
    add(
      "summary",
      info,
      (result.done ? "Finish" : "Stopped") + " · P" + result.place + " of 9 · " + result.level,
    );
    add("p", info, "Sheltered for " + fmt(result.draftTime) + " · simulated field");
    let idx = 1;
    for (const b of result.standings) {
      if (idx === result.place) add("b", info, idx++ + " · You · " + fmt(r.sec));
      add(
        "p",
        info,
        idx++ +
          " · " +
          b.name +
          " · " +
          b.role +
          " · " +
          (b.finish ? fmt(b.finish) : b.m + " m") +
          " · " +
          b.avg +
          " W",
      );
    }
    if (result.place === 9) add("b", info, "9 · You · " + fmt(r.sec));
    for (const split of result.splits)
      add("small", info, split.m + " m · " + fmt(split.time) + " · P" + split.place + "  ");
  }
  let line = [];
  if (a.np !== null && a.intensity != null)
    line.push(a.np + " W normalised", a.intensity.toFixed(2) + " IF", Math.round(a.load) + " load");
  if (a.hr) line.push(a.hr + " bpm avg", a.maxHR + " bpm max");
  if (a.rpm) line.push(a.rpm + " rpm avg");
  if (line.length) add("p", card, line.join(" · "));
  if (r.ftpEstimate)
    add("p", card, "Estimated FTP · " + r.ftpEstimate + " W. Review in Rider before making changes.");
  const more = add("details", card);
  add("summary", more, "Cadence, heart rate & splits");
  if (a.drift !== null)
    add(
      "p",
      more,
      "Power / pulse change · " + num(a.drift, 1) + "% between halves. Most useful for steady rides.",
    );
  const bands = ["<60", "60–69", "70–79", "80–89", "90+"];
  a.bins.forEach((v, i) => {
    if (v) add("p", more, bands[i] + " rpm · " + fmt(v));
  });
  if (!a.hr) add("p", more, "No heart rate recorded.");
  r.laps?.forEach((item, i) =>
    add(
      "p",
      more,
      "Lap " + (i + 1) + " · " + fmt(item.sec) + " · " + item.m + " m · " + item.avg + " W",
    ),
  );
}
function totals(el) {
  let report = Engine.report(historyList),
    box = add("section", el),
    info = add("details", box);
  add("summary", info, "Power records & weekly load");
  add(
    "p",
    info,
    "Last 7 days · " +
      Math.round(report.load) +
      " points. Previous 7 days · " +
      Math.round(report.previous) +
      " points. One hour at FTP is approximately 100.",
  );
  let chart = add("div", info, null, "chart");
  if (!Object.keys(report.best).length)
    add("p", info, "Save a KICKR session to build your power curve.");
  for (let [d, w] of Object.entries(report.best)) {
    let b = add("b", chart, (d < 60 ? d + " s" : d / 60 + " min") + " · " + w + " W");
    b.style.width = Math.max(45, (100 * w) / Math.max(1, ...Object.values(report.best))) + "%";
  }
}
function raceHintUpdate() {
  $("raceHint").hidden = config.opposition === "off";
  $("pacer").disabled = $("paceW").disabled = !$("raceHint").hidden;
}
raceHintUpdate();
for (let k of Object.keys(config)) {
  const field = $(k);
  if (!field) continue;
  const prop = typeof config[k] === "boolean" ? "checked" : "value";
  field[prop] = config[k];
  field.onchange = () => {
    config[k] = k === "paceW" ? clamp(Math.round(+field.value || 130), 40, 500) : field[prop];
    field[prop] = config[k];
    raceHintUpdate();
    localStorage.setItem("sceneConfig", JSON.stringify(config));
    preview();
  };
}
$("sensorHub").hidden = !native?.sensor;
Engine.workouts
  .slice(0, 9)
  .forEach(([name, desc], i) => (add("option", $("routine"), name + " · " + desc).value = i));
$("routine").value = 1;
// A short course for seeing a crest and both riding positions without a long lead-in.
book.unshift(...routeLibrary.map(localRoute), {
  ...makeRoute(
    "Summit sampler · 400 m",
    "Mountains",
    400,
    [0, 0, 0, 0, 0.4, 1.6, 3.4, 5.4, 7.4, 9, 9.6, 9, 7.4, 5.4, 3.4, 1.6, 0.4, 0, 0, 0, 0],
  ),
  stock: true,
  key: "stockSummit",
  origin: "Flat start · 10% climb · 10% descent",
});
populate();
setInterval(() => {
  if (!inRide) {
    hardware();
    sensorInfo();
  }
}, 1000);
tab(4);

let lanActive = false,
  lanTime = -Infinity,
  lanW = 0;
function displayPower() {
  const now = performance.now();
  return lanActive && connected && real && running && now - lastData < 4500 && now - lanTime < 600
    ? lanW
    : power;
}
function lanStatus(message) {
  lanActive = false;
  lanTime = -Infinity;
  $("lanToggle").textContent = "Connect";
  $("lanText").textContent = message;
  if (inRide) metrics();
}
function lanPower(w) {
  if (!lanActive) return;
  lanTime = performance.now();
  lanW = w;
  $("lanText").textContent = w + " W · receiving";
  if (inRide && real && running) metrics();
}
if (native?.hasLan?.()) {
  $("sensorHub").insertAdjacentHTML(
    "afterend",
    '<details><summary>Wi-Fi power · experimental</summary><p>Pair the same KICKR over Bluetooth first. Wi-Fi updates the watts display only. Recording, resistance and signal checks stay on Bluetooth.</p><div class=row><label>Local trainer IP<input id=lanIp placeholder="192.168.1.20" maxlength=15></label><label>Port<input id=lanPort type=number min=1024 max=65535 value=36866></label></div><button id=lanToggle>Connect</button><p id=lanText></p></details>',
  );
  $("lanToggle").onclick = () => {
    if (lanActive) {
      native.localPower("", 0);
      lanStatus("Disconnected");
      return;
    }
    if (!connected || !$("lanIp").value.trim())
      return lanStatus("Pair over Bluetooth and enter the trainer IP.");
    lanActive = true;
    $("lanText").textContent = "Waiting for power…";
    $("lanToggle").textContent = "Disconnect";
    native.localPower($("lanIp").value.trim(), +$("lanPort").value);
  };
}

function csvRows(rows) {
  const header = "seconds,distance_m,power_w,cadence_rpm,speed_mps,grade_pct,ascent_m,heart_bpm,meter_w";
  return [
    header,
    ...rows.map((r) =>
      Array.from({ length: 9 }, (_, i) => (Number.isFinite(r[i]) ? r[i] : "")).join(","),
    ),
  ].join("\r\n");
}
function traceInspector(el, rows) {
  const select = add("select", el);
  select.setAttribute("aria-label", "Chart metric");
  for (const [key, title] of [
    [2, "Power · W"],
    [3, "Cadence · rpm"],
    [7, "Heart rate · bpm"],
    [8, "Meter · W"],
    [5, "Grade · %"],
    [4, "Speed · km/h"],
  ]) {
    if (rows.some((r) => Number.isFinite(r[key]) && (key !== 7 || r[key] > 0)))
      add("option", select, title).value = key;
  }
  const canvas = add("canvas", el),
    ctx = canvas.getContext("2d");
  canvas.width = 900;
  canvas.height = 240;
  canvas.style.cssText =
    "display:block;width:100%;height:auto;background:#103b35;border-radius:12px;touch-action:pan-y;margin:8px 0";
  const out = add("p", el),
    seek = add("input", el);
  seek.type = "range";
  seek.min = 0;
  seek.max = rows.length - 1;
  seek.value = 0;
  seek.style.cssText = "width:100%;padding:0;accent-color:#13685a";
  seek.setAttribute("aria-label", "Inspect ride sample");
  let points = [],
    low,
    high;
  function draw() {
    const index = +seek.value,
      r = rows[index],
      span = Math.max(rows.length - 1, 1);
    const x = (i) => 22 + (856 * i) / span,
      y = (v) => 210 - (182 * (v - low)) / (high - low);
    ctx.clearRect(0, 0, 900, 240);
    ctx.strokeStyle = "#39625b";
    ctx.lineWidth = 2;
    ctx.fillStyle = "#39625b";
    for (let j = 0; j < 5; j++) ctx.fillRect(22, 28 + 45.5 * j, 856, 2);
    ctx.strokeStyle = "#ffa465";
    ctx.lineWidth = 3;
    ctx.beginPath();
    let pen = false;
    for (let i = 0; i < rows.length; i++) {
      if (points[i] == null) {
        pen = false;
        continue;
      }
      if (pen) ctx.lineTo(x(i), y(points[i]));
      else ctx.moveTo(x(i), y(points[i]));
      pen = true;
    }
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.fillRect(x(index) - 1, 10, 3, 215);
    if (points[index] != null) {
      ctx.beginPath();
      ctx.arc(x(index), y(points[index]), 8, 0, 2 * Math.PI);
      ctx.fill();
    }
    out.textContent =
      fmt(r[0]) +
      " · " +
      num(r[1] / 1000, 2) +
      " km · " +
      (points[index] == null ? "–" : num(points[index], 1)) +
      " " +
      select.selectedOptions[0].text.split(" · ")[1] +
      " · " +
      (r[7] || "–") +
      " bpm · " +
      r[2] +
      " W";
  }
  select.onchange = () => {
    const k = +select.value;
    points = rows.map((r) =>
      Number.isFinite(r[k]) && (k !== 7 || r[k] > 0) ? r[k] * (k === 4 ? 3.6 : 1) : null,
    );
    low = points.reduce((a, v) => Math.min(a, v ?? 0), 0);
    high = Math.max(
      low + 1,
      points.reduce((a, v) => Math.max(a, v ?? 0), 0),
    );
    draw();
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    scrub(e);
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) scrub(e);
  };
  function scrub(e) {
    const box = canvas.getBoundingClientRect();
    seek.value = Math.round(
      clamp((((e.clientX - box.left) * 900) / box.width - 22) / 856, 0, 1) * (rows.length - 1),
    );
    draw();
  }
  seek.oninput = draw;
  select.onchange();
}
