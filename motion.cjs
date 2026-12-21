const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(resolve(process.argv[2] || "Switchback.html")).href);
    const result = await page.evaluate(() => {
      const course = makeRoute("Motion test", "Forest", 1000, [0, 0]);
      course.coords = [
        [0, 0],
        [0.009, 0],
      ];
      setRoute(course);
      config.opposition = "club";
      config.camera = "chase";
      startRide();
      const b = raceState.field[0];
      raceState.field = [b];
      // Exercise the real animation loop, camera and rider transforms on a
      // deterministic clock, without waiting for the GPU between samples.
      engine.renderer.render = () => {};
      window.requestAnimationFrame = () => {};
      let stamp = 0;
      performance.now = () => stamp;
      lastFrame = 0;
      const gaps = [],
        times = [];
      let lateral = 0,
        correction = 0,
        previous;
      for (let frame = 0; frame < 90; frame++) {
        const tickIndex = Math.floor(frame / 3);
        last = 1000 + tickIndex * 100;
        stamp = 1000 + (frame * 1000) / 30;
        elapsed = 10 + tickIndex / 10;
        velocity = b.v = 10;
        dist = 100 + tickIndex;
        b.d = dist + 7 + (frame >= 60 ? 2.5 : 0);
        b.lane = frame >= 60 ? -0.43 : -2.73;
        b.w = 130;
        animate(stamp);
        const model = engine.field.models.get(b.id);
        const position = model.root.children[0].position;
        const gap = engine.cam.position.z - position.z - 4.45;
        if (frame < 60) gaps.push(gap);
        if (previous) {
          lateral = Math.max(lateral, Math.abs(position.x - previous.x));
          correction = Math.max(correction, Math.abs(gap - previous.gap));
        }
        previous = { x: position.x, gap };
        times.push(sceneState((stamp - last) / 1000).seconds);
      }
      pauseRide();
      return {
        range: Math.max(...gaps) - Math.min(...gaps),
        lateral,
        correction,
        clock: times.every((t, i) => !i || t > times[i - 1]),
        lastGap: previous.gap,
      };
    });
    console.log("Equal-speed gap variation and maximum frame deltas (m)", result);
    if (!process.argv[2]) {
      assert(result.range < 0.001 && result.clock);
      assert(result.lateral < 0.06 && result.correction < 0.07);
      assert(result.lastGap > 8 && result.lastGap <= 9.5);
    }
  } finally {
    await browser.close();
  }
})();
