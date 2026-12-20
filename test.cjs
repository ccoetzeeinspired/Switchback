const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  let b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    let p = await b.newPage({ viewport: { width: 390, height: 844 } }),
      errors = [];
    p.on("pageerror", (e) => {
      errors.push(String(e));
      console.log(e.stack);
    });
    p.on("console", (e) => console.log(e.text()));
    await p.goto(require("url").pathToFileURL(process.cwd() + "/assets/index.html").href);
    let run = (s) => p.evaluate(s);
    await run("if(window.privateTrack){generate();$('prompt').hidden=false}");
    await p.screenshot({ path: "out/home.png", fullPage: true });
    console.log(errors, await run("[route.len,route.gain,document.body.scrollWidth]"));
    assert.deepEqual(await run("[route.len,route.gain]"), [25000, 300]);
    await p.fill("#wish", "45 km coastal ride with 600 m of climbing, flat final 5 km");
    await p.click("#prompt .dark");
    assert.deepEqual(await run("[route.len,route.gain,route.heights.at(-200)]"), [45000, 600, 0]);
    await p.click("#start");
    await p.waitForTimeout(700);
    await p.screenshot({ path: "out/live.png", fullPage: true });
    await p.click("#pause");
    assert(await run("!running&&dist>0"));
    await p.click("#pause");
    await p.click("#live .row:last-child .wide");
    assert.equal(await run("historyList.length"), 1);
    await run("tab(1);startRide();elapsed=301;tick()");
    assert.equal(await run('$("target").textContent'), "108");
    await run(
      'finish(true);tab(0);importGPX(\'<gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><trkseg><trkpt lat="0" lon="0"><ele>0</ele></trkpt><trkpt lat="0" lon=".01"><ele>40</ele></trkpt></trkseg></trk></gpx>\')',
    );
    assert(await run("route.gain>=39&&Math.round(route.len)===1112"));
    await p.addInitScript(
      'window.calls=[];window.Bike={target:w=>calls.push(w),awake:()=>{},resetTrainer:()=>calls.push("reset")}',
    );
    await p.reload();
    await run("if(window.privateTrack)generate()");
    assert(await run("paired();startRide();!inRide"));
    assert(
      await run(
        'reading(70,85);startRide();lastData=-Infinity;tick();!running&&calls.length===2&&calls[1]==="reset"',
      ),
    );
    await run("finish(true);reading(65,81,1);quick(50)");
    assert(await run('calls.at(-1)===70&&$("gradient").textContent==="0.0%"'));
    await run("confirmed(70);reading(73,84,1);render(0)");
    assert(await run('$("ack").textContent.includes("accepted")&&$("rpm").textContent==="84"'));
    await run("dist=50;render(0)");
    assert(await run('calls.at(-1)===52&&$("gradient").textContent==="-3.0%"'));
    await p.screenshot({ path: "out/test.png", fullPage: true });
    await run("dist=100;render(0)");
    assert(await run('calls.at(-1)===88&&$("gradient").textContent==="+3.0%"'));
    await run("dist=150;tick()");
    assert(await run('!running&&calls.at(-1)==="reset"&&historyList[0].name==="Quick test"'));
    await run("tab(0);lost();quick(100);dist=200;render(0)");
    assert(await run('!real&&$("target").textContent==="88"&&testRoute.len===300'));
    await run("finish(true)");
    assert(await run('!testRoute&&$("gradient").hidden&&route.len===25000'));
    assert.deepEqual(errors, []);
    console.log("Passed");
  } finally {
    await b.close();
  }
})();
