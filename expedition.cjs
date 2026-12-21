const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 1300, height: 840 } }),
      errors = [];
    p.setDefaultTimeout(7000);
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 180));
    });
    p.on("pageerror", (e) => {
      console.log(e);
      errors.push(e.message);
    });
    await p.goto(require("node:url").pathToFileURL(process.cwd() + "/assets/index.html").href);
    const run = (s) => p.evaluate(s),
      shot = async (name) => {
        await p.waitForTimeout(130);
        await p.locator("#preview").screenshot({ path: "out/" + name + ".png" });
      };
    await p.click("#demoField");
    assert(
      await run(
        'raceState.level==="club"&&!real&&Math.abs(route.len-1800)<25&&config.opposition==="off"',
      ),
    );
    await run(
      "pauseRide();for(let j=0;j<83;j++){elapsed+=.25;motion(.25,Engine.grade(route,dist));dist+=velocity*.25;energy+=power*.25;record(.25,Engine.grade(route,dist))}render(0)",
    );
    await p.screenshot({ path: "out/atlantic.png" });
    await run("finish(true);tab(4);paired();hardware()");
    assert(await run('$("demoField").hidden&&!inRide'));
    await run("lost()");
    const cape = await run("featureRide();!!route.cape");
    if (!cape) await run('loadRoute("stockMap0")');
    assert(await run("!!engine.landscape&&!rendererError&&Atlas.regionFor(route)!==null"));
    assert(await run("Atlas.regions[0].heightAt(...Atlas.regions[0].project([-33.962,18.409]))>800"));
    await run('$("overlook").click();scout.pos=route.len*.741;scoutDraw()');
    await shot("fly");
    await run("scout.radius=25000;scoutDraw()");
    await shot("wide");
    await run('$("overlook").click();scout.pos=route.len*.751;scoutDraw()');
    await shot("road");
    if (cape) {
      const result = await p.evaluate(() => {
        const a = route,
          r = { ...rider, weight: 75, ftp: 180 };
        const sim = Race.start(a, r, "club");
        let d = 0,
          v = 0,
          t = 0,
          effort = 145;
        while (d < a.len && t < 72000) {
          const grade = Engine.grade(a, d);
          const shelter = Race.step(sim, 0.5, d);
          v = Engine.speed(v, effort, grade, 0.5, r, shelter);
          d = Math.min(a.len, d + v * 0.5);
          t += 0.5;
          Race.split(sim, d);
        }
        const res = Race.results(sim, d);
        const goal = Pacing.solve(a, r, 14400);
        return [res.done, d, res.place, t, res.splits.length, goal?.watts];
      });
      console.log("Full simulated Cape race and four-hour scenario", result);
      assert(result[0] && result[1] > 108000 && result[4] === 108 && result[5] > 0);

      for (const [name, d] of [
        ["capeTown", 1800],
        ["beach", 36500],
        ["summit", 80400],
        ["bay", 99000],
      ]) {
        await run("scout.pos=" + d + ";scoutDraw()");
        await shot(name);
      }
    }
    await run('$("fromHere").click()');
    assert(await run("route.len<sourceRoute.len&&route.coords.length===route.heights.length"));
    await run('whole();reverseRoute();$("tour").click()');
    await p.waitForFunction(() => scout.pos > 0);
    await run("tab(1)");
    assert(await run("!scout.playing&&!engine.landscape"));
    await run('tab(0);loadRoute("stockSummit");setStyle(true)');
    await p.selectOption("#opposition", "club");
    await run(
      'calculate(false);$("usePace").checked=true;startRide();pauseRide();for(let i=0;i<80;i++){elapsed+=.25;motion(.25,Engine.grade(route,dist));dist+=velocity*.25}render(0)',
    );
    assert(await run('activePace&&$("gapClock").textContent.includes("goal")'));
    assert(
      await run(
        'raceState.field.length===8&&$("rideInsight").textContent.includes("/ 9")&&!partner()&&!rendererError',
      ),
    );
    await run("record(.1,Engine.grade(route,dist))");
    await p.screenshot({ path: "out/peloton.png" });
    await run("dist=335;render(0)");
    await p.screenshot({ path: "out/finish.png" });
    await run(
      "dist=400;render(0);records=Array.from({length:61},(_,i)=>[i,400*i/60,145,85,7,2,2,112]);elapsed=60;finish(false)",
    );
    await p.getByRole("button", { name: "Replay", exact: true }).first().click();
    await p.waitForSelector("#cinema[open]");
    await p.click("#rollFilm");
    await p.waitForFunction(() => playback.time > 0);
    await p.click("#filmView");
    await p.click("#closeFilm");
    assert(await run('!inRide&&!running&&$("world").contains($("gl"))'));
    assert(await run("historyList[0].race.done&&historyList[0].race.standings.length===8"));
    const data = await run("makeBundle(historyList[0])");
    const other = await b.newPage({ viewport: { width: 375, height: 810 } });
    other.on("pageerror", (e) => errors.push(e.message));
    await other.goto(p.url());
    await other.evaluate(() => tab(2));
    await other.setInputFiles("#receiveFile", {
      name: "test.ride.json",
      mimeType: "application/json",
      buffer: Buffer.from(data),
    });
    await other.waitForFunction(() => historyList.length === 1);
    assert(
      await other.evaluate(
        () => historyList[0].mode === "Demo" && historyList[0].imported && historyList[0].courseReplay,
      ),
    );
    assert(
      await other.evaluate(async (data) => {
        try {
          await importBundle(data);
          return false;
        } catch {
          return historyList.length === 1;
        }
      }, data),
    );
    assert(
      await other.evaluate((data) => {
        let bad = JSON.parse(data);
        bad.course.type = "<img>";
        try {
          parseBundle(JSON.stringify(bad));
          return false;
        } catch {
          return true;
        }
      }, data),
    );
    await other.getByRole("button", { name: "Replay", exact: true }).click();
    await other.waitForSelector("#cinema[open]");
    assert(await other.evaluate(() => !inRide && playback.rows.length === 61 && !rendererError));
    await other.close();
    await run("tab(0);quick(50)");
    assert(await run("!raceState"));
    await run("finish(true)");
    await run("tab(4);openDesigner()");
    const pad = await p.locator("#surveyMap").boundingBox();
    for (const x of [0.43, 0.46, 0.48])
      await p.mouse.click(pad.x + pad.width * x, pad.y + pad.height * 0.6);
    await p.screenshot({ path: "out/designer.png" });
    assert(
      await run(
        "draftCourse.len>500&&draftCourse.heights.every((v,i,h)=>!i||Math.abs(v-h[i-1])<=2.001)",
      ),
    );
    await p.click("#traceRoute");
    assert(await run("route.sketch&&!!engine.landscape"));
    await run('tab(4);$("travelMore").click();$("travelGo").click()');
    await shot("scenic");
    assert(await run('route.sketch&&scout.mode==="air"'));
    await run("tab(0);setStyle(false);paired();reading(140,80,1);hardware()");
    assert(await run('$("demoField").hidden'));
    await run('lost();loadRoute("stockMap2");setStyle(false);$("demoField").click();finish(true)');
    assert(await run('!terrain&&route.key==="stockMap2"'));
    await run("tab(4)");
    for (const [width, height] of [
      [320, 610],
      [844, 390],
      [1366, 768],
    ]) {
      await p.setViewportSize({ width, height });
      await run('tab(4);$("demoField").click();pauseRide()');
      assert(await run("document.body.scrollWidth<=innerWidth&&!rendererError&&!real"));

      if (width > 800) assert(await run('$("profile").getBoundingClientRect().bottom<=innerHeight+2'));
      await run("finish(true)");
    }
    const pack = {
      name: "Sample region",
      format: "switchback-terrain-1",
      cols: 3,
      rows: 3,
      bounds: [18.3, -34.15, 18.45, -34.01],
      grid: Buffer.alloc(18).toString("base64"),
    };
    await p.setInputFiles(
      "#packFile",
      require("fs").existsSync("out/region.json")
        ? "out/region.json"
        : {
            name: "region.json",
            mimeType: "application/json",
            buffer: Buffer.from(JSON.stringify(pack)),
          },
    );
    await p.waitForFunction(() => $("packMessage").textContent === "Saved on this device.");
    await p.reload();
    await p.waitForFunction(() => Atlas.regions.length === 2);
    assert(await run('Atlas.regions[0].name==="Sample region"'));
    await run('tab(0);$("forgetPack").click()');
    await p.waitForFunction(() => Atlas.regions.length === 1);
    assert(await run("(()=>{try{Atlas.install({});return false}catch{return true}})()"));
    assert.deepEqual(errors, []);
    console.log("Terrain, tour, race, pacing, transfer, replay, drawing and viewport checks passed");
  } finally {
    await b.close();
  }
})();
