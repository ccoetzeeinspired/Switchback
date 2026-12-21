// Apply the native lease only to the Pass build. Fail loudly on source drift.
const fs = require('node:fs');
const path = require('node:path');
const lease = `
final class PassLease {
  private int next, owner;
  private long beat;
  synchronized int arm(long now, long sample, boolean allowed) {
    if (!allowed || owner != 0 || sample <= 0 || now - sample > 4000) return 0;
    if (++next <= 0) next = 1;
    beat = now;
    return owner = next;
  }
  synchronized void clear() { owner = 0; }
  synchronized boolean current(int id) { return id > 0 && id == owner; }
  synchronized boolean fresh(long now, long sample) {
    return owner > 0 && now - beat <= 3500 && sample > 0 && now - sample <= 5000;
  }
  synchronized boolean renew(int id, long posted, long now, long sample) {
    if (!current(id) || posted < beat || now - posted > 1000 || !fresh(now, sample)) return false;
    beat = posted;
    return true;
  }
}
`;

function guard(dir) {
  function adapt(src, dest, edits, suffix='') {
    let body = fs.readFileSync(src, 'utf8').replace(/\r\n/g,'\n');
    for (const [before, after] of edits) {
      if (body.split(before).length !== 2) throw Error('Guard source changed in ' + src + ': ' + before);
      body = body.replace(before, after);
    }
    fs.writeFileSync(dest, body + suffix);
  }
  adapt(path.resolve(__dirname,'../Ride.java'), path.join(dir,'Ride.java'), [
    ['boolean active, ready, ending, writeDone, accepted;', 'boolean active, writeDone, accepted;\n  volatile boolean ready, ending, resetQueued;'],
    ['long sample, heartbeat;\n  boolean foreground;', `volatile long sample;
  volatile boolean foreground;
  final PassLease lease = new PassLease();

  @JavascriptInterface
  public int armTrainer() {
    synchronized (lease) {
      return lease.arm(SystemClock.elapsedRealtime(), sample, foreground && ready && !ending && !resetQueued);
    }
  }

  void expireRide() {
    release();
    js("passNativePause()");
  }`],
    [`if ((active || pending != -1) && !ending && (now - heartbeat > 3500 || now - sample > 5000)) {
        release();
        js("pauseRide()");
        msg("Ride paused. Trainer reset requested.");
      }`,`if ((active || pending != -1) && !ending && !lease.fresh(now, sample)) expireRide();`],
    ['void close(String reason) {','void close(String reason) {\n    ready = false;\n    lease.clear();'],
    ['byte[] v = c.getValue().clone();','final long arrived = SystemClock.elapsedRealtime();\n      byte[] v = c.getValue().clone();'],
    ['if (watts >= 0) sample = SystemClock.elapsedRealtime();', 'if (watts >= 0) sample = arrived;'],
    ['js("reading(" + watts', 'if (now - arrived > 1000) return;\n          js("reading(" + watts'],
    ['msg("Trainer reset confirmed");','js("passResetConfirmed()");'],
    ['if (ending && pending != 1) {',`if (!ending && pending != 1 && !lease.fresh(SystemClock.elapsedRealtime(), sample)) expireRide();
    if (ending && pending != 1) {`],
    ['target(int watts)', 'target(int watts, int session)'],
    ['setLoad(Math.max(50, Math.min(watts, 300)));','setLoad(Math.max(50, Math.min(watts, 300)), session);'],
    ['slope(int hundredths)', 'slope(int hundredths, int session)'],
    ['setLoad(2000 + Math.max(-600, Math.min(800, hundredths)));','setLoad(2000 + Math.max(-600, Math.min(800, hundredths)), session);'],
    [`void setLoad(int request) {
    h.post(() -> {
      if (!foreground || !ready || ending) return;
      heartbeat = SystemClock.elapsedRealtime();
      if (sample == 0 || SystemClock.elapsedRealtime() - sample > 5000) {
        release();
        js("pauseRide()");
        msg("Pedal to get fresh power data.");
        return;
      }`,`void setLoad(int request, int session) {
    final long posted = SystemClock.elapsedRealtime();
    h.post(() -> {
      if (!foreground || !ready || ending || !lease.current(session)) return;
      if (!lease.renew(session, posted, SystemClock.elapsedRealtime(), sample)) {
        expireRide();
        return;
      }`],
    ['void release() {\n    if (ready && !ending && (active || pending != -1)) {\n      ending = true;',`void release() {
    synchronized (lease) {
      lease.clear();
      if (!ready || ending || (!active && pending == -1)) return;
      ending = true;
    }
    {`],
    ['public void resetTrainer() {\n    h.post(() -> release());',`public void resetTrainer() {
    resetQueued = true;
    lease.clear();
    h.post(() -> {
      release();
      resetQueued = false;
    });`],
    ['public void disconnect() {','public void disconnect() {\n    lease.clear();'],
    ['protected void onDestroy() {','protected void onDestroy() {\n    foreground = false;\n    lease.clear();']
  ], lease);
  const app = path.join(dir,'assets/app.js'), link=path.join(dir,'assets/link.js');
  adapt(app,app,[
    ['function resume() {',`let passSession = 0;
function passWarning(message) {
  const warning = $("pcAlert");
  if (!warning || !inRide) return statusMsg(message);
  warning.textContent = message;
  warning.hidden = false;
}
function passNativePause() {
  if (!inRide || !real) return;
  pauseRide();
  passWarning("Trainer connection or ride updates stalled. Paused. Resistance unconfirmed.");
}
function passResetConfirmed() {
  if (running) return;
  $("ack").textContent = "Trainer reset confirmed";
  if (inRide && !$("pcAlert").hidden) $("pcAlert").textContent =
    $("pcAlert").textContent.replace("Resistance unconfirmed.", "Trainer confirmed reset.");
  else if(!inRide) statusMsg("Trainer reset confirmed");
}
function resume() {
  if (running || !inRide) return;`],
    ['return statusMsg("Fresh power required. If disconnected, end this ride and pair again.");',
     `return passWarning("Fresh power required. If disconnected, end this ride and pair again.");
  if (real) {
    $("pause").textContent = "Resume";
    passSession = native.armTrainer?.();
    if (!Number.isInteger(passSession) || passSession <= 0) {
      return passWarning("Paused. Wait for trainer reset and fresh power before resuming.");
    }
  }`],
    ['  clearClickCommand();\n  running = false;',`  running = false;
  passSession = 0;
  if (real) native.resetTrainer();
  clearClickCommand();`],
    ['$("ack").textContent = "Paused";', '$("ack").textContent = real ? "Paused · reset requested, resistance unconfirmed" : "Paused";'],
    ['  native?.awake(false);\n  if (real) native.resetTrainer();','  native?.awake(false);'],
    ['  if (real && running) {\n    let now = performance.now();',`  if (real && running) {
    if (!passReady()) return window.passLost();
    let now = performance.now();
    if (!passSession || !connected || document.hidden || now - lastData > 4500) {
      pauseRide();
      return passWarning("Ride paused. Check trainer power. Resistance unconfirmed.");
    }`],
    ['native.slope(load);','native.slope(load, passSession);'],
    ['native.target(goal);','native.target(goal, passSession);'],
    ['return statusMsg("Power signal lost. Reset requested.");','return passWarning("Power signal lost. Paused. Resistance unconfirmed.");'],
    ['function lost() {','function lost() {\n  if(inRide && real) passWarning("Trainer disconnected. Resistance unknown. End the ride and pair again.");']
  ]);
  adapt(link,link,[
    ['const interrupted=active&&inRide;', 'const interrupted=inRide&&!view;'],
    ["warning.textContent='PC link lost · paused. Resume for standalone riding.';",
      "warning.textContent='PC link lost · paused. '+(real?'Resistance unconfirmed. ':'')+'Resume for standalone riding.';"]
  ]);
}
module.exports = {guard, lease};
