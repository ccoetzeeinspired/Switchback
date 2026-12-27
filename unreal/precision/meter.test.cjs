const {test}=require('node:test'),assert=require('node:assert/strict');
const {RideMeter,positiveGain}=require('./meter');
const {existsSync}=require('fs'),client=__dirname+'/../../out/precision-client/assets/engine.js';
test('Time weighting, missing fields, coasting, mixed commands and a partial bin',()=>{
 const m=new RideMeter(),rows=[];
 m.resume(0,100,90,0);m.command(0,150);
 m.push(200,300,-1);m.command(400,null);m.push(600,0,0);m.command(700,1700);
 m.advance(2450,(dt,w,row)=>{if(row)rows.push(row)});
 assert.deepEqual(rows,[[0,140,54,1,null],[1,0,0,1,1700]]);
 assert.deepEqual(m.partial(),[2,0,0,.45,1700]);
});
test('Pausing preserves fractional seconds, drops paused time and excludes stale target',()=>{
 const m=new RideMeter();
 m.resume(0,200,90,0);m.command(0,200);m.advance(400,()=>{});
 m.resume(60000,100,60,60000);
 let bin;m.advance(60600,(dt,w,row)=>{if(row)bin=row});
 assert.deepEqual(bin,[0,140,72,1,null]);assert.equal(m.report().steady,0);
});
test('Only healthy, acknowledged steady ERG contributes to tracking error',()=>{
 const m=new RideMeter();m.resume(0,0,80,0);m.command(0,200);
 for(let s=1;s<=15;s++)m.push(s*1000,s<5?60:s%2?220:190,90);
 m.advance(15000,()=>{});
 assert.equal(m.report().mae,15);assert.equal(m.report().bias,5);assert.equal(m.report().steady,10);
 m.push(18000,130,60);assert.ok(m.gap);assert.equal(m.report().maxGap,3000);
 m.advance(18000,()=>{});assert.equal(m.report().holds,1.5);
});
test('A 3-hour replay produces identical records under irregular update schedules',()=>{
 function run(period){
  const m=new RideMeter();m.resume(0,0,0,0);let n=0,work=0,second=0;
  for(let end=period;;end+=period){
   const t=Math.min(end,10800000);
   while(n<t){m.push(n,n%1000===0?400:100,80);n+=250}
   m.advance(t,(dt,w,row)=>{work+=w*dt;if(row){assert.equal(row[0],second++);assert.equal(row[1],175)}});
   if(t===10800000)break;
  }
  assert.equal(second,10800);assert.ok(Math.abs(work-1890000)<.001)
 }
 run(100);run(347);
});
test('Positive elevation uses profile deltas, includes short crests and clamps finish',()=>{
 const a={len:300,heights:[10,15,9,30]};
 assert.equal(positiveGain(a,0,310),26);
 assert.equal(positiveGain(a,50,250),13);
});
test('Independent power balance for steady climbing and flat speed, plus coasting and drafting',{skip:!existsSync(client)},()=>{
 const e=require(client),r={height:175,weight:75,bike:10,position:'Hoods',headwind:0,forgeModel:26};
 for(const hubPower of [false,true])for(const grade of [0,3,7,12]){
  const g=grade/100;let v=0;
  for(let i=0;i<300;i++)v=e.speed(v,200,grade,1,{...r,hubPower});
  const watts=v*(85*9.80665*(g+.005)/Math.sqrt(1+g*g)+.5*1.225*.34*v*v);
  assert.ok(Math.abs(watts-(hubPower?200:193))<.01);
  console.log(grade+'% '+(hubPower?'hub':'crank')+' '+(v*3.6).toFixed(2)+' km/h');
 }
 assert.ok(e.speed(10,0,0,1,r)<10);assert.ok(e.speed(10,0,-6,1,r)>10);
 assert.ok(e.speed(10,200,0,1,r,.25)>e.speed(10,200,0,1,r));
 assert.equal(e.load(7,12,50),350);assert.equal(e.load(7,12,100),700);
 assert.equal(e.load(-10,12,100),-600);assert.equal(e.load(10,12,100),800);
});
