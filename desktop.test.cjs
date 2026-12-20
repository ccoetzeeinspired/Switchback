const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } }),
      errors = [];
    p.setDefaultTimeout(5000);
    p.on("pageerror", (e) => {
      console.error(e.stack);
      errors.push(e.message);
    });
    p.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    await p.addInitScript(() => {
      window.sent = [];
      class Channel extends EventTarget {
        async startNotifications() {}
        emit(bytes) {
          this.value = new DataView(Uint8Array.from(bytes).buffer);
          this.dispatchEvent(new Event("characteristicvaluechanged"));
        }
        async writeValueWithResponse(bytes) {
          sent.push([...bytes]);
          setTimeout(() => this.emit([128, bytes[0], window.rejectNext ? 4 : 1]), 12);
        }
      }
      const d = new EventTarget(),
        cp = new Channel();
      window.bikeData = new Channel();
      d.gatt = {
        connected: true,
        disconnect() {
          this.connected = false;
        },
        async connect() {
          this.connected = true;
          return this;
        },
        async getPrimaryService() {
          return this;
        },
        async getCharacteristic(id) {
          return id === 0x2ad2 ? bikeData : cp;
        },
      };
      Object.defineProperty(navigator, "bluetooth", {
        value: { requestDevice: async () => d },
        configurable: true,
      });
    });
    await p.goto(require("node:url").pathToFileURL(process.cwd() + "/Switchback.html").href);
    const run = (s) => p.evaluate(s);
    assert(
      await run(
        '!$("today").hidden&&getComputedStyle($("hero")).backgroundImage.includes("data:image")',
      ),
    );
    await p.screenshot({ path: "out/desktop.png" });
    await p.click("#pair");
    await p.waitForFunction(() => connected);
    await run(
      "bikeData.emit([68,0,0]);bikeData.emit([84,0,0,0,172,0,1,2,3,158,0]);tab(0);setStyle(true);startRide()",
    );
    await p.waitForFunction(() => acknowledged !== null);
    assert(await run("cad===86&&power===158&&running"));
    assert.deepEqual(await run("sent.slice(0,3).map(x=>x[0])"), [0, 7, 17]);
    await p.keyboard.press("ArrowUp");
    assert.equal(await run("gear"), 13);
    await p.keyboard.press("Space");
    await p.waitForFunction(() => sent.at(-1)[0] === 1);
    await run("finish(true);setStyle(false);reading(145,84,1);startRide()");
    await p.waitForFunction(() => sent.at(-1)[0] === 5 && acknowledged !== null);
    await run("window.rejectNext=true;shift(1);nextSend=0;render(0)");
    await p.waitForFunction(() => !running && !connected);
    assert.deepEqual(errors, []);
    console.log(
      "Portable PC, offline, Bluetooth power, command order, keyboard, ERG, reset & rejection checks passed",
    );
  } finally {
    await b.close();
  }
})();
