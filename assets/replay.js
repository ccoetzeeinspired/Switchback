// Reuse the existing WebGL context. Playback never enters the live ride state.
const cinema = document.createElement("dialog");
cinema.id = "cinema";
cinema.innerHTML = `<div class=row><small>RIDE REPLAY</small><button id=closeFilm>Close</button></div>
<h2 id=filmName></h2><div id=screen></div>
<div id=filmStats></div>
<input type=range id=seekFilm min=0 step=.1 aria-label="Replay time">
<div class=row><button id=rollFilm>Play</button><select aria-label="Playback speed" id=filmSpeed><option>1</option><option selected>4</option><option>16</option><option>64</option></select><button id=filmView>Camera</button></div>
<p id=filmNote></p>`;
document.body.append(cinema);
let playback = null;
function courseSnapshot() {
  if (testRoute || view) return null;
  const { name, coords, len, type, heights, cape, reverse, startKm } = route;
  return { name, coords, len, type, heights, cape, reverse, startKm };
}
function replayButton(card, r) {
  if (!r.courseReplay) return;
  add("button", card, "Replay").onclick = async () => {
    const [course, rows] = await Promise.all([
      samples("get", "course-" + r.started),
      samples("get", r.started),
    ]).catch(() => []);
    if (inRide || view !== 2 || cinema.open) return;
    if (!course || !rows?.length) return statusMsg("Replay data unavailable for this ride.");
    const canvas = $("gl");
    playback = {
      course,
      rows,
      hidden: canvas.hidden,
      mode: 0,
      time: 0,
      end: rows.at(-1)[0],
      playing: false,
    };
    $("screen").append(canvas);
    canvas.hidden = false;
    $("filmName").textContent = r.name;
    $("seekFilm").max = playback.end;
    $("filmNote").textContent =
      "Recorded rider · speed selector in multiples of real time. No trainer commands.";
    $("rollFilm").textContent = "Play";
    cinema.showModal();
    drawFilm();
  };
}
function filmPause() {
  if (!playback) return;
  playback.playing = false;
  cancelAnimationFrame(playback.frame);
  $("rollFilm").textContent = "Play";
}
function drawFilm() {
  const f = playback;
  if (!f || !cinema.open) return;
  const rows = f.rows;
  let lo = 0,
    hi = rows.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (rows[mid][0] <= f.time) lo = mid;
    else hi = mid;
  }
  const a = rows[lo],
    b = rows[hi],
    k = clamp((f.time - a[0]) / Math.max(0.001, b[0] - a[0]), 0, 1);
  const d = a[1] + k * (b[1] - a[1]),
    row = k > 0.5 ? b : a;
  const cameras = ["chase", "eyes", "high"];
  if (Atlas.regionFor(f.course)) cameras.push("air");
  const camera = cameras[f.mode % cameras.length];
  $("filmView").textContent = {
    eyes: "First person",
    high: "High chase",
    chase: "Chase",
    air: "Fly over",
  }[camera];
  $("filmStats").textContent =
    hoursText(f.time) +
    " · " +
    num(d / 1000, 2) +
    " km · " +
    row[2] +
    " W · " +
    row[3] +
    " rpm · " +
    row[5] +
    "%" +
    (row[7] ? " · " + row[7] + " bpm" : "");
  $("seekFilm").value = f.time;
  try {
    engine ??= new SwitchWorld($("gl"));
    engine.draw(f.course, d, {
      ...config,
      kit: rider.kit,
      live: true,
      camera,
      rpm: row[3],
      speed: row[4],
      seconds: f.time,
      flight: camera === "air" ? { radius: 980, yaw: 0 } : null,
    });
  } catch {
    filmPause();
    $("filmNote").textContent = "3D replay unavailable on this display.";
    $("gl").hidden = true;
  }
}
$("seekFilm").oninput = () => {
  filmPause();
  playback.time = +$("seekFilm").value;
  drawFilm();
};
$("filmView").onclick = () => {
  playback.mode++;
  drawFilm();
};
$("rollFilm").onclick = () => {
  const f = playback;
  if (f.playing) return filmPause();
  if (f.time >= f.end) f.time = 0;
  f.playing = true;
  $("rollFilm").textContent = "Pause";
  let last = performance.now();
  const loop = (now) => {
    if (f !== playback || !f.playing || document.hidden) return filmPause();
    if (now - last >= 33) {
      f.time = Math.min(f.end, f.time + Math.min(0.25, (now - last) / 1000) * +$("filmSpeed").value);
      last = now;
      drawFilm();
      if (f.time >= f.end) return filmPause();
    }
    f.frame = requestAnimationFrame(loop);
  };
  f.frame = requestAnimationFrame(loop);
};
function closeReplay() {
  if (!playback) return;
  filmPause();
  $("road").after($("gl"));
  $("gl").hidden = playback.hidden;
  playback = null;
  if (cinema.open) cinema.close();
}
$("closeFilm").onclick = closeReplay;
cinema.oncancel = closeReplay;
cinema.onclose = closeReplay;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) filmPause();
});
window.addEventListener("resize", () => {
  if (playback) drawFilm();
});
