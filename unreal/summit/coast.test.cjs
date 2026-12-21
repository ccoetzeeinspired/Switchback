const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'Littoral.inl'),'utf8');

test('wet/dry filter preserves a constant and its weights slide continuously across cells',()=>{
 // Reference tent kernel over the two neighbouring interpolated samples.
 const tent=i=>[0,.25,.5,.25,0][i];
 for(const a of ['AX','AY']){
  const row=source.split('\n').find(s=>s.includes('W'+a[1]+'[]='));
  const tokens=row.slice(row.indexOf('{')+1,row.indexOf('}')).split(',');
  assert.deepEqual(tokens,['1.-'+a,'2.-'+a,'1.+'+a,a]);
 }
 for(let j=0;j<=100;j++){
  const f=j/100;
  const weights=[1-f,2-f,1+f,f].map(n=>n*.25);
  const reference=weights.map((_,i)=>tent(i+1)*(1-f)+tent(i)*f);
  assert.ok(weights.every((w,i)=>Math.abs(w-reference[i])<1e-12));
  assert.ok(Math.abs(weights.reduce((p,q)=>p+q,0)-1)<1e-12);
 }
});

test('terrain, foam and ocean use the same sampled shoreline',()=>{
 const edits=new Map(),dest='virtual/';
 const read=name=>edits.get(name)??fs.readFileSync(path.resolve(__dirname,'../..',name),'utf8');
 const save=(name,value)=>edits.set(name,value);
 // Capture only source edits to avoid requiring any packaged UE binaries.
 const patches=[];
 const fixture='  const double Proximity=0;\n  Quad(SeaVertex(A));\n  if(B.XY.X-A.XY.X>8.1)continue;';
 save(dest+'Source/Pass/Coast.inl',fixture);
 require('./coast.cjs')({dest,read,save,overlay:(file,from,to)=>patches.push({file,from,to})});
 const output=patches.map(p=>p.to).join('\n');
 assert.match(output,/const double Ht=Littoral\(P\)/);
 assert.match(output,/const double Z=Littoral\(XY,&Cover\)/);
 assert.match(output,/WaterCorner\(A,0\);WaterCorner\(B,1\);WaterCorner\(D,2\);WaterCorner\(E,3\)/);
 assert.match(output,/UV\[UV.Num\(\)-4\+Corner\].Y=Site.Near/);
 assert.match(output,/Surface.y\*30\.-Seconds/);
});
