const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const own=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
test("Chapman's Peak rock beds maintain lane clearance and ordered joints",()=>{
 const source=own('Escarpment.inl');
 const beds=source.match(/Layers\[\]=\{([^}]+)\}/)[1].split(',').map(Number);
 assert.equal(beds.length,9);
 assert.equal(beds[8],1);
 const {max,min,sin,cos}=Math;
 for(let i=0;i<2400;i++){
  const chain=i*.57+10570,dip=7000-i*.39;
  const facet=cos(.32*dip+.35*chain)*.31+cos(.79*chain)*.18;
  const swell=.77+.21*sin(chain*.084)+.13*sin(.21*dip-.05*chain);
  const setback=6.48+.54*cos(.12*chain)+.24*sin(.58*dip)+facet;
  const high=max(.4,min(23,.86*(i%57-.4)))*swell;
  const gap=min(.155,high*.012);
  assert.ok(setback>5.12);
  let prev=-1.8;
  for(const [j,t] of beds.entries()){
   const chisel=.32*sin(chain*.6+j*2.3)+.16*cos(.95*dip-j);
   const flute=.48*sin(.31*chain+.8*j)+.34*sin(.43*dip+.37*j);
   const face=max(5.38,setback+flute+chisel+t*(1.4+swell*3.5));
   const top=t*high+.014*high*sin(.27*dip+j*.75);
   const front=max(5.19,face-.19-chisel*.44);
   assert.ok(front>5.12 && top-1.65*gap>prev);
   prev=top;
  }
 }
});
test('rock and flowering scrub staging uses exactly one hook per surface',t=>{
 const memory={},read=f=>memory[f]??fs.readFileSync(f,'utf8'),save=(f,data)=>memory[f]=data;
 const dest=path.resolve(__dirname,'../../out/Atlas60')+'/';
 const base=dest+'Source/Pass/Granite.inl';
 if(!fs.existsSync(base))return t.skip('Stage the Atlas 6.0 reference first');
 const overlay=(f,a,b)=>{
  const before=read(dest+f);
  assert.equal(before.split(a).length,2);
  save(dest+f,before.replace(a,b));
 };
 const old=process.cwd();
 try{
  process.chdir(path.resolve(__dirname,'../..'));
  require('./cliffs.cjs')({dest,read,save,overlay});
  for(const name of ['Proteas','Escarpment'])assert.ok(read(base).includes('#include "'+name+'.inl"'));
  assert.ok(read(dest+'ShadersAtlas/surface.hlsl').includes('if(layer==14)'));
 }finally{process.chdir(old)}
});
