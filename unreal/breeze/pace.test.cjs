const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
const {plan} = require('./pace.js');
const rider = Object.freeze({weight:75,bike:9,height:178,position:'Hoods',headwind:0,forgeModel:26});
const course = Object.freeze({len:6000, heights:[0,0,75,175,175,100,0]});
function check(p,len,w){
  assert.ok(p.seconds > 0 && p.seconds <= p.flatSeconds);
  assert.ok(p.sections.length >= 5 && p.sections.length <= 12);
  let seconds=0, work=0, d=0;
  for(const s of p.sections){
    assert.equal(s.start,d);
    assert.ok(s.end>s.start && s.seconds>0 && s.watts>=30 && s.watts<=650);
    seconds+=s.seconds;work+=s.seconds*s.watts;d=s.end;
  }
  assert.equal(d,len);
  assert.ok(Math.abs(seconds-p.seconds)<1e-6);
  assert.ok(Math.abs(work/seconds-p.avg)<1e-6);
  assert.ok(p.avg<=w+1e-8 && p.avg>=w-.02);
}
test('rolling GPX saves time at the same time-weighted solo power',()=>{
  const p=plan(course,rider,180);
  check(p,course.len,180);
  assert.ok(p.seconds<p.flatSeconds-5);
  assert.ok(p.sections[1].watts>p.sections.at(-1).watts);
});
test('uniform solo course and power limits return a steady plan',()=>{
  for(const w of [30,180,650]){
    const p=plan({len:3000,heights:[100,100]},rider,w);
    check(p,3000,w);
    assert.equal(p.seconds,p.flatSeconds);
    assert.ok(p.sections.every(s=>s.watts===w));
  }
  assert.throws(()=>plan(course,rider,NaN));
});
test('browser uses zero drafting and forwards position to the directional drag model',()=>{
  const base = fs.existsSync(__dirname+'/../../out/works-client/assets/engine.js')?'../../out/works-client/assets/':'../../assets/';
  const physics=require(base+'engine.js');
  const track={len:4500,heights:[10,10]};
  // Supply a synthetic out-and-back wind to isolate the route protocol.
  const ctx={window:{},Engine:{...physics,speed(v,w,g,dt,r,draft,a,d){
    assert.equal(draft,0);assert.equal(a,track);assert.ok(d>=0 && d<track.len);
    return physics.speed(v,w,g,dt,{...r,headwind:d<2250?22:-22},0);
  }}};
  vm.runInNewContext(fs.readFileSync(require.resolve(base+'pacing.js'),'utf8')
    .replace('physics.speed(v, watts, g, dt, r)','physics.speed(v, watts, g, dt, r, 0, a, d)')
    +'\n'+fs.readFileSync(require.resolve('./pace.js'),'utf8'),ctx);
  const p=ctx.window.PaceWind.plan(track,rider,190);
  check(p,track.len,190);
  assert.ok(p.sections[0].watts>p.sections.at(-1).watts);
});
