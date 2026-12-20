const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }),
      errors = [];
    p.setDefaultTimeout(4000);
    p.on("pageerror", (e) => {
      console.error(e.stack);
      errors.push(e.message);
    });
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text());
    });
    await p.addInitScript(() => {
      window.calls = [];
      window.Bike = {
        hasLan: () => true,
        localPower: () => {},
        sensor: () => {},
        riding: () => {},
        controllers: () => {},
        awake: () => {},
        target: (w) => calls.push(w),
        slope: (g) => calls.push("g" + g),
        resetTrainer: () => calls.push("reset"),
      };
    });
    await p.goto(require("url").pathToFileURL(process.cwd() + "/assets/index.html").href);
    const run = (s) => p.evaluate(s),
      shot = async (name, fullPage = false) => {
        await p.waitForTimeout(150);
        await p.screenshot({ path: "out/" + name + ".png", fullPage });
      };
    assert(await run('view===4&&!$("today").hidden&&document.body.scrollWidth<=390'));
    await shot("today");
    await run('newPlan();$("agenda").parentNode.open=true');
    assert.equal(await run('$("agenda").querySelectorAll("article").length'), 24);
    await p.click("#review");
    assert(await run("view===1&&plan.scheduled&&plan.len>0"));
    await shot("training");
    await run("composeSession()");
    assert(await run("plan.len===1200&&plan.blocks.length===10"));
    await run("rider.ftp=40;assessment(true);rider.ftp=180");
    const xml =
      '<workout_file><name>Tempo over hills</name><workout><Warmup Duration="120" PowerLow=".4" PowerHigh=".7"/><IntervalsT Repeat="3" OnDuration="90" OffDuration="30" OnPower="1" OffPower=".55"/><Cooldown Duration="120" PowerLow=".65" PowerHigh=".4"/></workout></workout_file>';
    await p.setInputFiles("#zwo", {
      name: "blocks.zwo",
      mimeType: "application/xml",
      buffer: Buffer.from(xml),
    });
    await p.waitForFunction(() =>
      document.getElementById("sessionNote").textContent.includes("Tempo over hills"),
    );
    assert(
      await run("plan.len===600&&plan.heights[0]===.4&&plan.heights[119]===.7&&plan.blocks.length===8"),
    );
    assert(
      await run(
        '(()=>{try{parseZwo("<workout><FreeRide/></workout>");return false}catch{return true}})()',
      ),
    );
    await run("assessment(false);paired();reading(115,78,1);startRide()");
    assert(await run('calls[0]==="g0"&&free()'));
    await run("finish(true);assessment(true);reading(100,88,1);startRide()");
    assert(await run('typeof calls.at(-1)==="number"&&calls.at(-1)<=rider.cap'));
    await run("finish(true);lost();tab(4);leg()");
    assert(await run("route.leg&&route.len<15100"));
    await run(
      "featureRide();setStyle(true);startRide();velocity=7;dist=route.cape?81800:2500;odometer=dist+5;paceSpeed=7;elapsed=120;lapTime=90;lapMeters=dist-200;energy=21000;lapJoules=16400;render(.1);markLap()",
    );
    assert(await run("lapList.length===1&&drafting>0&&engine&&rendererError===false"));
    await p.setViewportSize({ width: 852, height: 393 });
    await shot("chase");
    await run('config.weather="rain";config.light="blue";config.camera="high";render(.01)');
    await shot("rain");
    await run(
      'cycleCamera();cycleCamera();pauseRide();finish(true);tab(4);leg();setStyle(false);paired();reading(152,87,1);sensorState(0,"Heart rate",true);sensorValue(0,132);sensorValue(1,95);sensorValue(2,155);startRide();elapsed=62;dist=500;render(.1)',
    );
    assert(await run("records.at(-1)[7]===132&&records.at(-1)[3]===95&&records.at(-1)[8]===155"));
    await run('$("lanIp").value="192.168.0.4";$("lanToggle").click();lanPower(182)');
    assert(await run("displayPower()===182&&power===152"));
    await run("lanTime-=601");
    assert(await run("displayPower()===152"));
    await run("sensorTimes.fill(-Infinity);render(.1)");
    assert(await run("heart()===null&&rpmNow()===87"));
    await run("lastData=-Infinity;tick()");
    assert(await run('!running&&calls.at(-1)==="reset"'));
    await run(
      "finish(true);tab(0);setStyle(false);reading(150,85,1);startRide();records=Array.from({length:1800},(_,i)=>[i,i*7,150,85,7,2,0,132]);elapsed=1800;dist=route.len;energy=270000;peak=150;ascent=225;zoneTimes[2]=1800;finish(false)",
    );
    assert(
      await run(
        'historyList[0].analysis.np===150&&historyList[0].analysis.hr===132&&legPosition(featured())>0&&tcx(historyList[0],records.slice(0,5)).includes("<HeartRateBpm>")',
      ),
    );
    await run('document.querySelector("#history section:last-child details:last-of-type").open=true');
    await p.waitForSelector('[aria-label="Inspect ride sample"]');
    assert(await run('csvRows(records).split("\\n").length===1801'));
    await p.selectOption('[aria-label="Chart metric"]', "7");
    await p.setViewportSize({ width: 360, height: 740 });
    await shot("analysis");
    await run("tab(4);today()");
    await shot("week");
    await p.reload();
    assert(await run('schedule.days===3&&Engine.report(historyList).count===1&&$("trip").value>0'));
    for (const [width, height] of [
      [320, 625],
      [390, 844],
      [740, 360],
      [1280, 720],
    ]) {
      await p.setViewportSize({ width, height });
      for (const view of [0, 1, 2, 3, 4]) {
        const w = await run("tab(" + view + ");document.body.scrollWidth");
        assert(w <= width, "overflow " + view + " " + w + " at " + width);
      }
    }
    assert.deepEqual(errors, []);
    console.log(
      "1.0 dashboard, ZWO, sensors, plan, assessments, 3D, stages, recovery & viewport checks passed",
    );
  } finally {
    await b.close();
  }
})();
