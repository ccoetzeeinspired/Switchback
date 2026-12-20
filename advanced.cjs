const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const page = await b.newPage({ viewport: { width: 390, height: 844 } });
    let errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.stack);
    });
    page.on("console", (m) => {
      if (m.type() === "error") console.log(m.text());
    });
    await page.addInitScript(() => {
      window.calls = [];
      window.Bike = {
        riding: () => {},
        awake: () => {},
        resetTrainer: () => calls.push("reset"),
        slope: (x) => calls.push(x),
        target: (x) => calls.push("power" + x),
        saveActivity: (xml) => (window.activity = xml),
      };
    });
    await page.goto(require("url").pathToFileURL(process.cwd() + "/assets/index.html").href);
    const run = (s) => page.evaluate(s),
      shot = (name) => page.screenshot({ path: "out/" + name + ".png", fullPage: true });
    await run("tab(0)");
    const stats = await run("[route.name,route.len,route.gain,rendererError,document.body.scrollWidth]");
    console.log(stats);
    assert(!stats[3]);
    assert.equal(stats[4], 390);
    await shot("route");
    if (await run("route.cape")) {
      assert(Math.abs(stats[1] - 108870) < 100);
      assert(stats[2] > 800 && stats[2] < 1400);
      await run('$("splits").children[2].click()');
      assert(await run("Math.abs(route.len-9000)<50&&route.coords.length===route.heights.length"));
      await run("reverseRoute();reverseRoute();whole()");
      assert(await run("route.len>108000"));
    }
    await run('tab(3);$("fieldweight").value=82;$("fieldftp").value=210;$("rider").requestSubmit()');
    assert(await run("rider.weight===82&&rider.ftp===210"));
    await shot("profile");
    await run("tab(1);customWorkout()");
    assert(await run("plan.custom&&plan.len===1200&&base()===210"));
    await run(
      "tab(0);setStyle(true);paired();reading(125,85,1);startRide();dist=route.cape?80020:350;velocity=6;lastData=performance.now();render(.1);shift(1);confirmed(lastGoal);render(0)",
    );
    assert(await run("gear===13&&calls.at(-1)===lastGoal-2000"));
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(300);
    await shot("terrain");
    assert(await run("document.body.scrollWidth<=844"));
    await run("pauseRide()");
    assert(await run('calls.at(-1)==="reset"'));
    await run("finish(false)");
    await shot("log");
    await page.waitForTimeout(150);
    await run("exportRide(historyList[0])");
    await page.waitForFunction(() => !!window.activity, null, { timeout: 3000 });
    assert(
      await run(
        'new DOMParser().parseFromString(activity,"application/xml").querySelector("Watts").textContent==="125"',
      ),
    );
    await run('lost();tab(0);$("wish").value="8 km forest ride, 120 m climbing";generate();saveRoute()');
    await page.reload();
    await run("loadRoute(book.at(-1).key)");
    assert(await run("rider.weight===82&&route.len===8000&&route.gain===120&&historyList.length"));
    await run("startRide();dist=530;render(.1)");
    await shot("forest");
    await run("finish(true);tab(1);workout(2);startRide();dist=30000;render(.2);finish(true)");
    await run("tab(0)");
    await shot("wide");
    await page.setViewportSize({ width: 360, height: 760 });
    await run("tab(0);loadRoute(book.at(-1).key)");
    assert(await run("document.body.scrollWidth<=360"));
    await run('$("wish").value="30-minute easy coast ride, two climbs towards the end";generate()');
    assert(
      await run(
        "Math.abs(estimate(route,true)-1800)<120&&route.heights[Math.floor(route.heights.length/3)]===0",
      ),
    );
    const xml =
      '<gpx><trk><trkseg><trkpt lat="-33" lon="18"><ele>0</ele><time>2026-01-01T12:00:00Z</time></trkpt><trkpt lat="-33.001" lon="18"><ele>3</ele><time>2026-01-01T12:00:05Z</time></trkpt><trkpt lat="-33.002" lon="18"><ele>2</ele><time>2026-01-01T12:00:18Z</time></trkpt></trkseg></trk></gpx>';
    await page.evaluate((xml) => importGPX(xml), xml);
    assert(await run('route.times.length===route.heights.length&&$("syncGPX").checked'));
    if (require("fs").existsSync("out/sync.mp4")) {
      await page.setInputFiles("#film", "out/sync.mp4");
      await page.waitForFunction(() => document.getElementById("video").readyState >= 1, null, {
        timeout: 4000,
      });
      await run("startRide();dist=route.len/2;velocity=6;render(.01)");
      await page.waitForFunction(() => document.getElementById("video").currentTime > 4, null, {
        timeout: 4000,
      });
      assert(await run('!$("video").hidden&&$("video").currentTime<7'));
      await run("pauseRide()");
      assert(await run('$("video").paused'));
      await run("finish(true);detach()");
      console.log("GPX video sync passed");
    }
    await run("paired();reading(80,75,1);startRide();dist=route.len;elapsed=25;tick()");
    await page.waitForTimeout(150);
    await run("tab(0);reading(80,75,1);startRide()");
    await page.waitForFunction(() => !document.getElementById("ghost").hidden, null, { timeout: 2000 });
    await run('finish(true);lost();rider.graphics="lite";preview()');
    assert(await run('!$("road").hidden&&$("gl").hidden'));
    assert.deepEqual(errors, []);
    console.log("Advanced checks passed");
  } finally {
    await b.close();
  }
})();
