const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const read=file=>fs.readFileSync(path.resolve(__dirname,'../..',file),'utf8').replace(/\r/g,'');
test('Sky patches apply once after cliffs and keep animated hulls separate from the rock material',()=>{
 const files=new Map(),dest='out/Atlas60/';
 const ctx={dest,read:f=>files.get(f)??read(f),save:(k,v)=>files.set(k,v),overlay:(f,a,b)=>{
  const t=ctx.read(dest+f);
  assert.equal(t.split(a).length,2,'Missing or ambiguous '+f+' hook '+a);
  files.set(dest+f,t.replace(a,b));
 }};
 require('./cliffs.cjs')(ctx);
 require('./sky.cjs')(ctx);
 const wind=ctx.read(dest+'ShadersAtlas/wind.hlsl');
 const sea=ctx.read(dest+'Source/Pass/Coast.inl');
 const id=sea.match(/SetSurface\((\d+)\);\s*const int HullFirst/)[1];
 assert.ok(wind.includes('Surface.x-'+id+'.'));
 assert.ok(!ctx.read(dest+'ShadersAtlas/surface.hlsl').includes('layer=='+id));
 for(const t of files.values())assert.equal(t.split('{').length,t.split('}').length);
});
test('Signed gull span and flock phase survive packing without changing the wing root',()=>{
 for(let id=0;id<48;id++)for(const span of [-.94,-.43,0,.43,.94]){
  const uv=Math.fround(4*id+span),phase=Math.round(uv*.25);
  assert.ok(phase===id);
  assert.ok(Math.abs((uv-phase*4)-span)<.00001);
 }
});
