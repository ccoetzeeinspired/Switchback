const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 980, height: 480 } }),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(require("node:url").pathToFileURL(process.cwd() + "/assets/index.html").href);
    await p.evaluate(() => {
      tab(0);
      config.pacer = false;
      setStyle(true);
      startRide();
      pauseRide();
      window.drawSlope = (grade, camera, rpm = 82, speed = 10) => {
        const a = makeRoute("Summit pass", "Mountains", 600, [0, 6 * grade]);
        a.coords = [
          [0, 0],
          [1, 0],
        ];
        const opt = { ...sceneState(), live: true, partner: false, rpm, speed, camera };
        engine.draw(a, 120, { ...opt, live: false });
        engine.draw(a, 120, opt);
        const bike = engine.scene
          .getObjectByName("rider")
          .parent.children.filter((x) => x.name === "rider")[1];
        const path = engine.path;
        const ahead = engine.cam.position.clone().set(-1.58, path[55].y, -165);
        $("title").textContent = "Slope comparison";
        $("mini").hidden = true;
        $("gradient").textContent = (grade > 0 ? "+" : "") + grade + "%";
        return {
          head: bike.getObjectByName("head").position.y,
          hip: bike.getObjectByName("shorts").position.y,
          visible: bike.visible,
          road: ahead.project(engine.cam).y,
          grade: ((path[41].y - path[40].y) / 3) * 100,
          tilt: bike.rotation.x,
        };
      };
    });
    for (const camera of ["chase", "eyes", "high"]) {
      const frames = [];
      for (const grade of [-10, 0, 10]) {
        const frame = await p.evaluate(([g, c]) => drawSlope(g, c), [grade, camera]);
        frames.push(frame);
        assert(Math.abs(frame.grade - grade) < 0.001);
        assert.equal(frame.visible, camera !== "eyes");
        await p.locator("#gl").screenshot({ path: "out/" + camera + grade + ".png" });
      }
      const [down, flat, up] = frames;
      console.log(
        camera,
        frames.map((x) => x.road.toFixed(3)),
      );
      assert(up.road > flat.road + 0.09 && flat.road > down.road + 0.09);
      if (camera !== "eyes") {
        assert(up.hip > flat.hip + 0.04 && down.head < flat.head - 0.16);
        assert(Math.abs(up.tilt - Math.atan(0.1)) < 0.001);
        assert.equal(await p.evaluate((c) => drawSlope(10, c, 0).hip, camera), flat.hip);
        assert.equal(await p.evaluate((c) => drawSlope(-10, c, 80, 0).head, camera), flat.head);
      }
    }
    const result = await p.evaluate(() => {
      finish(true);
      loadRoute("stockSummit");
      setStyle(true);
      startRide();
      pauseRide();
      const values = [];
      for (let i = 0; i <= route.len; i += 10) {
        dist = i;
        elapsed += 0.2;
        velocity = 10;
        render(0);
        const bike = engine.scene.children.filter((x) => x.name === "rider")[1];
        values.push([
          Engine.grade(route, i),
          bike.getObjectByName("head").position.y,
          engine.cam.rotation.x,
        ]);
      }
      return values;
    });
    assert(result.some((x) => x[0] >= 9) && result.some((x) => x[0] <= -9));
    for (let i = 1; i < result.length; i++) {
      assert(result[i].every(Number.isFinite));
      assert(Math.abs(result[i][1] - result[i - 1][1]) < 0.15);
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
