// Desktop wrapper, included only in the single-file edition.
(() => {
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName))
      return;
    const k = e.key.toLowerCase();
    if (k === "f") {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen().catch(() => {});
      return;
    }
    if (!inRide) return;
    if (k === " ") {
      e.preventDefault();
      running ? pauseRide() : resume();
    } else if (k === "c") cycleCamera();
    else if (k === "l" && running) markLap();
    else if (running && !testRoute) {
      if (["+", "=", "arrowup", "arrowdown", "-"].includes(k)) {
        e.preventDefault();
        shift(k === "-" || k === "arrowdown" ? -1 : 1);
      }
    }
  });
  addEventListener("load", () => {
    document
      .getElementById("hardware")
      .parentElement.insertAdjacentHTML(
        "beforeend",
        "<details><summary>Keyboard shortcuts</summary><p>F for fullscreen · Space to pause or resume · ↑ and ↓ to adjust effort · L for a lap · C for camera.</p></details>",
      );
  });
  if (!navigator.bluetooth || window.Bike) return;
  let device,
    control,
    pending,
    desired,
    busy = false,
    owned = false,
    started = false,
    lock,
    opening = false;
  function drop(message) {
    const d = device;
    device = control = desired = null;
    owned = started = false;
    pending?.reject();
    if (d?.gatt.connected) d.gatt.disconnect();
    lost();
    statusMsg(message);
  }
  function command(op, bytes = []) {
    return new Promise((resolve, reject) => {
      let timer = setTimeout(() => done(false), 3500);
      function done(ok) {
        clearTimeout(timer);
        if (pending?.op === op) pending = null;
        ok ? resolve() : reject();
      }
      pending = { op, resolve: () => done(true), reject: () => done(false) };
      control.writeValueWithResponse(Uint8Array.of(op, ...bytes)).catch(() => done(false));
    });
  }
  async function pump() {
    if (busy || !control) return;
    busy = true;
    const active = control;
    try {
      while (active === control && desired) {
        if (desired.reset) {
          desired = null;
          if (owned) await command(1);
          owned = started = false;
        } else if (!owned) {
          await command(0);
          owned = true;
        } else if (!started) {
          await command(7);
          started = true;
        } else {
          const { sim, value } = desired;
          desired = null;
          await command(sim ? 17 : 5, sim ? [0, 0, value, value >> 8, 50, 40] : [value, value >> 8]);
          if (running) confirmed(sim ? 2000 + value : value);
        }
      }
    } catch {
      if (active === control) drop("Trainer control failed. Check resistance before reconnecting.");
    } finally {
      busy = false;
    }
  }
  function send(goal) {
    if (control) {
      desired = goal;
      pump();
    }
  }
  async function connect() {
    if (opening || device) return;
    opening = true;
    try {
      const d = await navigator.bluetooth.requestDevice({ filters: [{ services: [0x1826] }] });
      device = d;
      d.addEventListener("gattserverdisconnected", () => {
        if (device === d) drop("Bluetooth disconnected. Check resistance.");
      });
      const server = await d.gatt.connect(),
        service = await server.getPrimaryService(0x1826);
      const data = await service.getCharacteristic(0x2ad2),
        cp = await service.getCharacteristic(0x2ad9);
      let previous = 0;
      data.addEventListener("characteristicvaluechanged", (e) => {
        if (device !== d || control !== cp) return;
        const v = e.target.value;
        if (v.byteLength < 2) return;
        const f = v.getUint16(0, true);
        let i = 2 + (f & 1 ? 0 : 2) + (f & 2 ? 2 : 0),
          rpm = -1,
          w = -1;
        if (f & 4 && v.byteLength >= i + 2) rpm = Math.floor(v.getUint16(i, true) / 2);
        for (let m = 4; m <= 32; m *= 2) if (f & m) i += m === 16 ? 3 : 2;
        if (f & 64 && v.byteLength >= i + 2) w = Math.max(0, v.getInt16(i, true));
        const t = performance.now();
        if (w >= 0 || rpm >= 0) reading(w, rpm, previous && t > previous ? 1000 / (t - previous) : 0);
        previous = t;
      });
      cp.addEventListener("characteristicvaluechanged", (e) => {
        const v = e.target.value;
        if (
          control === cp &&
          v.byteLength >= 3 &&
          v.getUint8(0) === 128 &&
          pending?.op === v.getUint8(1)
        ) {
          v.getUint8(2) === 1 ? pending.resolve() : pending.reject();
        }
      });
      await data.startNotifications();
      await cp.startNotifications();
      if (d === device) {
        control = cp;
        paired();
      }
    } catch (e) {
      drop(
        e.name === "NotFoundError"
          ? "Pairing cancelled."
          : "Could not open FTMS. Wake the trainer and close other riding apps.",
      );
    } finally {
      opening = false;
    }
  }
  window.Bike = {
    connect,
    choose: () => document.getElementById("file").click(),
    disconnect: () => drop("Disconnected"),
    minimize() {},
    slope: (v) => send({ sim: true, value: clamp(v, -600, 800) }),
    target: (v) => send({ value: clamp(v, 50, rider.cap) }),
    resetTrainer: () => send({ reset: true }),
    async awake(on) {
      try {
        if (!on) await lock?.release();
        else {
          lock = await navigator.wakeLock?.request("screen");
          if (!running) await lock?.release();
        }
      } catch {}
    },
  };
})();
