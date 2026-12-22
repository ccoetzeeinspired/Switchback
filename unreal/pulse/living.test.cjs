const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),dest='out/Atlas61/';
const readSource=f=>fs.readFileSync(path.resolve(root,f),'utf8').replace(/\r/g,'');
test('spectator layer stages after 6.1 flora and flight without blocking tree wind',t=>{
 if(!fs.existsSync(path.join(root,dest,'Source/Pass/Granite.inl')))return t.skip('6.1 project required for staging');
 const cache=new Map();
 const read=k=>cache.get(k)??readSource(k),save=(k,v)=>cache.set(k,v);
 const overlay=(f,a,b)=>{
  const x=read(dest+f);
  assert.equal(x.split(a).length,2,'expected exactly one '+a);
  save(dest+f,x.replace(a,b));
 };
 require('./living.cjs')({dest,read,save,overlay});
 const granite=read(dest+'Source/Pass/Granite.inl'),pen=read(dest+'Source/Pass/Peninsula.inl');
 const wind=read(dest+'ShadersAtlas/wind.hlsl');
 assert.ok(pen.indexOf('Spectators.inl')>pen.indexOf('const bool Rail='));
 assert.ok(pen.indexOf('Spectators.inl')<pen.indexOf('if(Esplanade){'));
 assert.ok(granite.indexOf('auto BendTips=')<granite.indexOf('if(!CrowdStation)'));
 assert.ok(granite.indexOf('Escarpment.inl')<granite.indexOf('if(!CrowdStation)'));
 assert.ok(granite.indexOf('Proteas.inl')>granite.indexOf('if(!CrowdStation)'));
 assert.equal(granite.split('{').length,granite.split('}').length);
 for(const layer of [3,8,18,19,20])assert.ok(wind.includes('Surface.x-'+layer+'.'));
});
test('frustum rebuild keeps the same crowd clusters and protects start and finish towers',()=>{
 const fans=readSource('unreal/pulse/Spectators.inl');
 assert.match(fans,/Fans\(19117\+I\*21\+S\*13\)/);
 assert.match(fans,/CrowdLeft>5&&Length>240\./);
 assert.match(fans,/I!=78&&I!=76/);
 assert.doesNotMatch(fans,/Start|TimeSeconds|Clock/);
 const active=(i,s,len)=>{
  const left=Math.floor(len)-i,zone=(i+s*19+416)%208;
  const festival=(i>=34&&i<114)||(left<88&&left>6);
  const watch=zone<14||(i%5000>=4956&&i%5000<=4990);
  return i>0&&left>5&&len>240&&i!==78&&i!==76&&i%48!==0&&i%20!==0&&(festival||watch);
 };
 for(const len of [200,241,600,1000,2000,29000,108870])for(const s of [-1,1]){
  for(const i of [0,76,78,len-4,len-2,len])assert.equal(active(i,s,len),false);
  const crowd=Array.from({length:60},(_,j)=>2*j).filter(i=>active(i,s,len));
  assert.ok(len<=240?crowd.length===0:crowd.length>=25);
 }
});
test('fan animation weights remain distinct in half precision and signs clear the road',()=>{
 for(let phase=0;phase<28;phase++)for(let j=0;j<=100;j++){
  const packed=2*phase+j/100;
  // The coarsest fp16 step below 64 is 1/32.
  const q=Math.round(packed*32)/32;
  assert.equal(Math.floor(q/2),phase);
  assert.ok(Math.abs((q-2*phase)-j/100)<=1/64);
 }
 // Bound the phone, hands and arm displacement at maximum body width and yaw.
 const minKerb=4.56,projected=Math.max(.43+.073,.31+.245*1.16*Math.sin(.54)+.05,.245+.355*1.16*Math.sin(.54)+.06);
 assert.ok(minKerb-projected-.09>3.94);
});
