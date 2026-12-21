// Pacing and climbs are read-only guides. They never enter the control loop.
let forecast = null,
  activePace = null,
  segmentRun = [],
  segmentBest = [],
  lastSector = 0;
const hoursText = (s) =>
  [Math.floor(s / 3600), Math.floor(s / 60) % 60, Math.floor(s) % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
$("routeCard").insertAdjacentHTML(
  "beforeend",
  `<details id="strategy">
<summary>Finish time calculator</summary>
<p>Estimate a solo ride at steady power, or work backwards from a time goal. Uses your bike, body, position, wind and the elevation profile. Excludes stops and drafting.</p>
<div class=row><label>Power · W<input type=number id="soloWatts" min=30 max=650></label><label>Goal · minutes<input type=number min=1 max=4320 id="finishBy" value=240></label></div>
<div class=row><button id="predict">Estimate time</button><button id="solveGoal">Find watts</button></div>
<div id="forecast"></div>
<label id="pinPace" hidden><input type=checkbox id="usePace"> Show time gap during ride</label>
<p>Planning only. This estimate does not change the trainer target or your power cap.</p></details>`,
);
$("rideInsight").insertAdjacentHTML("afterend", '<p id="gapClock" hidden></p>');
function keyPace() {
  return JSON.stringify([
    rider.weight,
    rider.bike,
    rider.height,
    rider.position,
    rider.headwind,
    rider.ftp,
  ]);
}
function paceReset() {
  if (forecast?.a === route && forecast.profile === keyPace()) return;
  forecast = null;
  $("soloWatts").value = Math.max(30, Math.round(rider.ftp * 0.68));
  $("pinPace").hidden = true;
  $("usePace").checked = false;
  $("forecast").replaceChildren();
}
function calculate(solve) {
  const box = $("forecast");
  box.replaceChildren();
  forecast = null;
  $("pinPace").hidden = true;
  $("usePace").checked = false;
  try {
    const p = solve
      ? Pacing.solve(route, rider, +$("finishBy").value * 60)
      : Pacing.simulate(route, rider, +$("soloWatts").value);
    if (!p) throw Error("No solution in the 30–650 W, 72-hour model. Try another target.");
    forecast = { ...p, a: route, profile: keyPace() };
    $("soloWatts").value = p.watts;
    add("h2", box, hoursText(p.seconds) + " · " + p.watts + " W");
    const percent = Math.round((100 * p.watts) / rider.ftp);
    add(
      "p",
      box,
      num((route.len / p.seconds) * 3.6, 1) +
        " km/h · " +
        percent +
        "% FTP · " +
        Math.round((p.watts * p.seconds) / 1000) +
        " kJ",
    );
    if (percent > 100)
      add("p", box, "Above your saved FTP. This is a mathematical estimate, not a recommended effort.");
    if (p.watts > rider.cap) add("p", box, "Above your current ERG cap.");
    const table = add("div", box, null, "paceTable");
    for (let i = 1; i <= 5; i++) {
      const m = (route.len * i) / 5;
      add("span", table, num(m / 1000, 2) + " km");
      add("b", table, hoursText(Pacing.timeAt(p, m)));
    }
    $("pinPace").hidden = false;
  } catch (e) {
    add("p", box, e.message);
  }
}
$("predict").onclick = () => calculate(false);
$("solveGoal").onclick = () => calculate(true);
function clearForecast() {
  forecast = null;
  $("usePace").checked = false;
  $("pinPace").hidden = true;
  $("forecast").replaceChildren();
}
$("soloWatts").oninput = $("finishBy").oninput = clearForecast;
function setupDirector() {
  lastSector = 0;
  activePace = null;
  segmentRun = [];
  segmentBest = [];
  $("gapClock").hidden = true;
  if (view || testRoute) return;
  if (forecast?.a === route && forecast.profile === keyPace() && $("usePace").checked)
    activePace = forecast;
  segmentRun = Pacing.sectors(route, climbsOf(route));
  const id = routeId(route);
  if (real)
    for (const ride of historyList) {
      if (ride.mode !== "KICKR" || ride.routeId !== id) continue;
      for (const c of ride.sectors || [])
        segmentBest[c.id] = Math.min(c.sec, segmentBest[c.id] ?? Infinity);
    }
}
function guideStep(old, dt) {
  if (!segmentRun.length) return;
  while (lastSector < segmentRun.length) {
    const c = segmentRun[lastSector];
    if (dist < c.start) return;
    Pacing.capture(c, old, dist, elapsed, dt, power);
    if (dist < c.end - 0.001) break;
    if (c.sec) {
      const prior = segmentBest[c.id];
      c.record = !!(real && prior && c.sec < prior);
      clearTimeout(lapTimer);
      $("lapFlash").hidden = false;
      $("lapFlash").textContent =
        (c.record ? "New best · " : "") +
        "Climb " +
        (c.id + 1) +
        " · " +
        fmt(c.sec) +
        " · " +
        c.avg +
        " W";
      lapTimer = setTimeout(() => ($("lapFlash").hidden = true), 4500);
      chime();
    }
    lastSector++;
  }
}
function gapClock() {
  const labels = [];
  if (activePace) {
    const delta = elapsed - Pacing.timeAt(activePace, dist);
    labels.push(
      hoursText(activePace.seconds) +
        " goal · " +
        fmt(Math.abs(delta)) +
        (delta > 0 ? " behind" : " ahead"),
    );
  }
  const c = segmentRun[lastSector];
  if (c && c.startTime != null) {
    const pb = segmentBest[c.id];
    labels.push(
      "Climb " + (c.id + 1) + " · " + fmt(elapsed - c.startTime) + (pb ? " / PB " + fmt(pb) : ""),
    );
  }
  $("gapClock").hidden = !labels.length;
  $("gapClock").textContent = labels.join(" · ");
}
function directorResult() {
  return {
    sectors: segmentRun
      .filter((c) => c.endTime != null)
      .map(({ id, sec, avg, record, rise }) => ({ id, sec, avg, record, rise })),
    goalSec: activePace?.seconds,
  };
}
function showSectors(card, r) {
  if (r.goalSec && r.complete) {
    const d = r.sec - r.goalSec;
    add(
      "p",
      card,
      hoursText(Math.abs(d)) + (d > 0 ? " behind" : " ahead of") + " target of " + hoursText(r.goalSec),
    );
  }
  if (!r.sectors?.length) return;
  const el = add("details", card);
  add("summary", el, r.sectors.length + " climbs completed");
  for (const c of r.sectors)
    add(
      "p",
      el,
      "#" +
        (c.id + 1) +
        " · ↑ " +
        Math.round(c.rise) +
        " m · " +
        fmt(c.sec) +
        " · " +
        c.avg +
        " W" +
        (c.record ? " · New best" : ""),
    );
}
