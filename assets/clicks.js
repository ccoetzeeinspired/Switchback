// One native callback per group of newly pressed keys. Repeats are removed in ClickInput.
const clickLabels = ["←", "↑", "→", "↓", "A", "B", "Y", "Z", "−", "+"];
const clickDefaults = [
  "previous",
  "next",
  "next",
  "previous",
  "pause",
  "hide",
  "previous",
  "next",
  "easier",
  "harder",
];
const clickActions = {
  easier: "Easier",
  harder: "Harder",
  pause: "Pause",
  previous: "Previous readout",
  next: "Next readout",
  hide: "Hide readout",
  off: "Off",
};
let clickBindings = JSON.parse(localStorage.getItem("clickBindings") || "null") || clickDefaults.slice();
let clickOnline = [false, false],
  clickBusy = false,
  clickActive = false,
  clickPage = 0,
  clickWaiting = null,
  clickSerial = 0;
function clickRefresh() {
  const count = clickOnline.filter(Boolean).length;
  $("clickCount").textContent = clickBusy
    ? "Searching…"
    : count
      ? count + " of 2 connected"
      : "Pair controllers";
  $("clickLive").hidden = !count && !clickActive;
  $("clickLive").textContent = clickOnline.map((ok, i) => (ok ? ["L", "R"][i] : "·")).join(" ");
  $("clickLive").classList.toggle("missing", count < 2);
  $("clickFind").disabled = clickBusy || count === 2;
  $("clickFind").textContent = clickBusy
    ? "Searching…"
    : count === 2
      ? "Connected"
      : count
        ? "Find missing Click"
        : "Find Clicks";
}
function clickScan(active) {
  clickBusy = active;
  clickRefresh();
}
function clickState(side, status, battery, firmware, ready) {
  clickOnline[side] = ready;
  if (ready) clickActive = true;
  const meta = [status];
  if (battery >= 0) meta.push(battery + "%");
  if (firmware) meta.push("v" + firmware);
  $("handState" + side).textContent = meta.join(" · ");
  $("hand" + side).classList.toggle("online", ready);
  if (!ready) clearClickCommand();
  if (status === "Offline" && !clickOnline.some(Boolean)) clickActive = false;
  clickRefresh();
}
function clearClickCommand() {
  if (clickWaiting) clearTimeout(clickWaiting.timer);
  clickWaiting = null;
}
function clickOverlay() {
  const el = $("clickReadout");
  el.hidden = !clickPage || !inRide;
  if (el.hidden) return;
  const speed = elapsed > 0.5 ? num((dist / elapsed) * 3.6, 1) : 0;
  const values = [
    "",
    Math.round(energy / (elapsed || 1)) + " W avg · " + peak + " W peak",
    speed + " km/h avg · " + num(power / rider.weight, 2) + " W/kg",
    "FTP " + rider.ftp + " W · " + rider.cadence + " rpm goal",
  ];
  el.textContent = values[clickPage];
}
function clickPress(side, bits) {
  if (!clickOnline[side]) return;
  const actions = [],
    names = [];
  for (let i = 0; i < clickLabels.length; i++) {
    if (!(bits & (1 << i))) continue;
    let el = $("clickKey" + i);
    el.classList.add("pressed");
    clearTimeout(el.flash);
    el.flash = setTimeout(() => el.classList.remove("pressed"), 550);
    names.push(clickLabels[i]);
    actions.push(clickBindings[i]);
  }
  if (!names.length) return;
  $("lastPress").textContent =
    "Test " +
    ++clickSerial +
    " · " +
    (side ? "Right" : "Left") +
    " · " +
    names.join(" + ") +
    " · " +
    actions.map((x) => clickActions[x]).join(", ");
  if (!inRide || !running || document.hidden) return;
  if (actions.includes("pause")) {
    clearClickCommand();
    pauseRide();
    return;
  }
  for (const action of actions) {
    if (action === "hide") clickPage = 0;
    if (action === "next" || action === "previous")
      clickPage = (clickPage + (action === "next" ? 1 : 3)) % 4;
  }
  clickOverlay();
  if (testRoute) return;
  const up = actions.includes("harder"),
    down = actions.includes("easier");
  if (!up && !down) return;
  if (up && down) {
    clearClickCommand();
    return;
  }
  const dir = up ? 1 : -1;
  // Treat opposite shifts within one short chord as neutral. Preserve rapid repeats.
  if (clickWaiting) {
    const prior = clickWaiting.dir;
    clearClickCommand();
    if (dir !== prior) return;
    shift(prior);
  }
  clickWaiting = {
    dir,
    timer: setTimeout(() => {
      clickWaiting = null;
      if (inRide && running && !testRoute && !document.hidden && clickOnline[side]) shift(dir);
    }, 85),
  };
}
function restoreClicks() {
  clickBindings = clickDefaults.slice();
  localStorage.removeItem("clickBindings");
  clickBindings.forEach((v, i) => ($("bind" + i).value = v));
}
function initClicks() {
  if (!native?.controllers) return;
  $("clickPanel").hidden = false;
  for (const [side, ids] of [
    [0, [8, 0, 1, 2, 3]],
    [1, [9, 4, 5, 6, 7]],
  ]) {
    const card = add("div", $("hands"), null, "clickHand");
    card.id = "hand" + side;
    const title = side ? "Right" : "Left";
    add("strong", card, title);
    const status = add("p", card, "Offline");
    status.id = "handState" + side;
    const keys = add("div", card, null, "clickKeys");
    for (const i of ids) {
      const key = add("b", keys, clickLabels[i]);
      key.id = "clickKey" + i;
      const label = add("label", $("bindings"), title + " " + clickLabels[i], "row");
      const select = add("select", label);
      select.id = "bind" + i;
      for (const [value, name] of Object.entries(clickActions))
        add("option", select, name).value = value;
      select.value = clickBindings[i];
      select.onchange = () => {
        clickBindings[i] = select.value;
        localStorage.setItem("clickBindings", JSON.stringify(clickBindings));
      };
    }
  }
  clickRefresh();
}
initClicks();
