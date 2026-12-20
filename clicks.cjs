const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 360, height: 760 } }),
      errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    await p.addInitScript(() => {
      window.Bike = { controllers: (enable) => clickScan(enable), riding: () => {}, awake: () => {} };
    });
    await p.goto(require("url").pathToFileURL(process.cwd() + "/assets/index.html").href);
    const run = (s) => p.evaluate(s),
      settle = () => p.waitForTimeout(140);
    await p.click("#clickPanel summary");
    await p.click("#clickFind");
    assert(await run("clickBusy"));
    await run(
      'clickScan(false);clickState(0,"Connected",70,"1.1.0",true);clickState(1,"Connected",80,"1.1.0",true);clickPress(1,512)',
    );
    assert(
      await run('!inRide&&$("lastPress").textContent.includes("Right")&&document.body.scrollWidth<=360'),
    );
    await p.screenshot({ path: "out/clicks.png" });
    await run("tab(0);setStyle(true);startRide();clickPress(1,512)");
    await settle();
    assert.equal(await run("gear"), 13);
    await run("clickPress(0,256);clickPress(1,512)");
    await settle();
    assert.equal(await run("gear"), 13);
    await run("clickPress(0,256);clickPress(0,256)");
    await settle();
    assert.equal(await run("gear"), 11);
    await run("clickPress(1,512);clickState(1,'Disconnected',-1,'',false)");
    await settle();
    assert.equal(await run("gear"), 11);
    await run("clickState(1,'Connected',80,'1.1.0',true);clickPress(1,128)");
    assert(await run('!$("clickReadout").hidden'));
    await p.setViewportSize({ width: 800, height: 360 });
    await p.screenshot({ path: "out/clickride.png" });
    await run("clickPress(1,512);clickPress(1,16)");
    await settle();
    assert(await run("!running&&gear===11"));
    await run("finish(true);setStyle(false);startRide();clickPress(1,512)");
    await settle();
    assert.equal(await run("offset"), 5);
    await run("finish(true);quick(50);clickPress(1,512)");
    await settle();
    assert.equal(await run("offset"), 0);
    await run('finish(true);$("bind5").value="easier";$("bind5").onchange()');
    await p.reload();
    assert.equal(await run("clickBindings[5]"), "easier");
    await run("restoreClicks()");
    assert.equal(await run("clickBindings[5]"), "hide");
    assert.deepEqual(errors, []);
    console.log("Controller panel, mappings, pause, shifts and chord checks passed");
  } finally {
    await b.close();
  }
})();
