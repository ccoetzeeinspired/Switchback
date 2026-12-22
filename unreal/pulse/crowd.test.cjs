const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const inject=require('./crowd.cjs'),{crowdAt,audience}=inject;
test('applause follows the crowd, tapers to silence and separates road sides',()=>{
 for(const side of [-1,1]){
  assert.equal(crowdAt(10,239,side,17).cheer,0);
  assert.ok(crowdAt(62,2500,side,17).applause>.9);
  assert.ok(crowdAt(2456,2500,side,17).applause>.9);
  assert.equal(crowdAt(310,2500,side,17).cheer,0);
  const d=208-side*19+7;
  assert.ok(crowdAt(d,2500,side,17).applause>.6);
  assert.ok(crowdAt(d,2500,-side,17).applause<.05);
  assert.ok(crowdAt(d-15,2500,side,17).pitch>1);
  assert.ok(crowdAt(d+15,2500,side,17).pitch<1);
 }
});
test('six shared-buffer crowd voices stay bounded across the Cape route and zero when disabled',()=>{
 const buffers=[],gains=[];
 const mix=audience({createBuffer(channels,n,sampleRate){
  const data=new Float32Array(n);
  return {getChannelData:()=>data,data,duration:n/sampleRate};
 }},(pan,offset,buffer)=>{
  const i=gains.length;
  gains.push(0);
  buffers.push(buffer);
  assert.ok(Math.abs(pan)<1&&offset>=0&&offset<buffer.duration);
  return (level,hz,rate)=>{
   assert.ok(level>=0&&level<.09&&hz<8000&&rate>.9&&rate<1.1);
   gains[i]=level;
  };
 });
 assert.equal(gains.length,6);
 assert.equal(new Set(buffers).size,3);
 for(const {data} of new Set(buffers)){
  const peak=data.reduce((v,s)=>Math.max(v,Math.abs(s)),0);
  assert.ok(peak>.1&&peak<4);
 }
 let bells=0;
 for(let d=0;d<=108870;d+=11){
  mix(d,108870,23);
  if(gains[2]>0||gains[5]>0)bells++;
 }
 assert.ok(bells>0);
 mix(50,0,0);
 assert.ok(gains.every(x=>x===0));
});
test('audio patch compiles against 6.1 and sends all voices along the previous mute path',t=>{
 const file=path.resolve(__dirname,'../../out/velum-client/assets/link.js');
 if(!fs.existsSync(file))return t.skip('6.1 client required');
 const source=inject(fs.readFileSync(file,'utf8'));
 assert.doesNotThrow(()=>new Function(source));
 assert.match(source,/voices\.push\(gain\)/);
 assert.match(source,/for\(const gain of voices\)gain\.gain\.setTargetAtTime\(0,/);
 assert.throws(()=>inject(source));
});
