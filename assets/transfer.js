// A portable ride is data only. Rebuild metrics and never import app preferences or control values.
async function makeBundle(r) {
  const rows = await samples("get", r.started);
  if (!rows?.length) throw Error("This ride has no samples.");
  const course = await samples("get", "course-" + r.started);
  const { started, name, mode, style, sec, ftp, complete } = r;
  return JSON.stringify({
    format: "switchback-ride-2",
    started,
    name,
    mode,
    style,
    sec,
    ftp,
    complete,
    course,
    rows,
  });
}
async function exportBundle(r) {
  try {
    const data = await makeBundle(r);
    if (data.length > 19000000) throw Error("Ride file too large.");
    if (native?.saveActivity) native.saveActivity(data);
    else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
      a.download = "Switchback-" + r.started + ".ride.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }
  } catch (e) {
    statusMsg(e.message);
  }
}
function parseBundle(data) {
  const check = (ok) => {
    if (!ok) throw Error("Invalid Switchback ride file.");
  };
  const range = (v, l, h) => Number.isFinite(v) && v >= l && v <= h;
  check(typeof data === "string" && data.length <= 19000000);
  const { format, started, name, mode, style, sec, ftp, complete, course, rows } = JSON.parse(data);
  check(
    format === "switchback-ride-2" &&
      Number.isSafeInteger(started) &&
      range(started, 1, Date.now() + 86400000),
  );
  check(
    typeof name === "string" &&
      name.length <= 512 &&
      ["Demo", "KICKR"].includes(mode) &&
      ["ERG", "Terrain"].includes(style),
  );
  check(
    range(sec, 0, 259200) &&
      range(ftp, 40, 600) &&
      Array.isArray(rows) &&
      rows.length > 0 &&
      rows.length <= 259201,
  );
  let previous = -1,
    distance = 0,
    energy = 0,
    peak = 0;
  const zones = Array(7).fill(0);
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    check(Array.isArray(row) && row.length >= 7 && row.length <= 9);
    const [s, d, w, c, v, g, m, hr, meter] = row;
    check(
      Number.isInteger(s) &&
        s > previous &&
        s <= sec + 1 &&
        range(d, distance, 9000000) &&
        range(w, 0, 32767) &&
        range(c, -1, 32767) &&
        range(v, 0, 33) &&
        range(g, -100, 100) &&
        range(m, 0, 9000000),
    );
    check((hr == null || range(hr, 0, 300)) && (meter == null || range(meter, 0, 32767)));
    previous = s;
    distance = d;
    const dt = Math.min(1, Math.max(0, sec - s));
    energy += w * dt;
    peak = Math.max(peak, w);
    zones[zoneLimits.findIndex((z) => w <= ftp * z)] += dt;
  }
  let track;
  if (course) {
    const { type, len, heights, coords, cape, reverse, startKm } = course;
    check(
      ["Coast", "Forest", "Mountains"].includes(type) && range(len, 1, 1000000) && distance <= len + 2,
    );
    check(
      Array.isArray(heights) &&
        heights.length >= 2 &&
        heights.length <= 50002 &&
        heights.every((v) => range(v, -1000, 20000)),
    );
    if (coords != null)
      check(
        Array.isArray(coords) &&
          coords.length === heights.length &&
          coords.every(
            (p) => Array.isArray(p) && p.length === 2 && range(p[0], -90, 90) && range(p[1], -180, 180),
          ),
      );
    track = {
      ...makeRoute(name, type, len, heights),
      coords,
      cape: !!cape,
      reverse: !!reverse,
      startKm: range(startKm, 0, 1000) ? startKm : 0,
    };
  }
  const record = {
    started,
    name,
    mode,
    style,
    sec,
    ftp,
    complete: complete === true && (!track || distance >= track.len - 2),
    courseReplay: !!track,
    routeId: track ? routeId(track) : null,
    imported: true,
    date: new Date(started).toLocaleDateString(),
    km: (distance / 1000).toFixed(2),
    avg: Math.round(energy / (sec || 1)),
    zones: zones.map(Math.round),
    analysis: Engine.metrics(rows, ftp, sec),
    peak,
    work: Math.round(energy / 1000),
    ascent: rows.at(-1)[6],
  };
  return { rows, track, record };
}
let transferring = false;
async function importBundle(data) {
  if (transferring || inRide) throw Error("Finish the active session first.");
  const { record, track, rows } = parseBundle(data);
  const key = record.started;
  if (historyList.some((r) => r.started === key)) throw Error("That ride is already in your log.");
  transferring = true;
  try {
    await samples("add", key, rows);
    try {
      if (track) await samples("put", "course-" + key, track);
      const updated = [record, ...historyList].sort((a, b) => b.started - a.started);
      localStorage.setItem("rides", JSON.stringify(updated));
      historyList = updated;
    } catch (err) {
      await samples("delete", key);
      if (track) await samples("delete", "course-" + key);
      throw err;
    }
  } finally {
    transferring = false;
  }
}
function importPanel(el) {
  const panel = add("details", el);
  add("summary", panel, "Transfer a ride between devices");
  add(
    "p",
    panel,
    "Choose Ride file on a saved activity and copy the .ride.json to your other device. Files include location and recorded sensor data. Keep them private. Import adds one ride, its samples and available replay. Summary values are recalculated. Trainer rides count towards totals.",
  );
  const input = add("input", panel);
  input.type = "file";
  input.accept = ".json";
  input.hidden = true;
  input.id = "receiveFile";
  const pick = add("button", panel, "Import ride file");
  pick.onclick = () => input.click();
  const note = add("p", panel);
  input.onchange = async () => {
    const f = input.files[0];
    if (!f) return;
    pick.disabled = true;
    try {
      if (f.size > 20000000) throw Error("File too large.");
      await importBundle(await f.text());
      if (view === 2 && !inRide) historyView();
      statusMsg("Ride imported.");
    } catch (e) {
      note.textContent = e instanceof SyntaxError ? "Unreadable ride file." : e.message;
    } finally {
      pick.disabled = false;
      input.value = "";
    }
  };
}
