const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const garage=require('./garage.cjs');
function run(raw){
 const out={};
 garage({dir:'',read:()=>'',save:(name,x)=>out[name]=x});
 const context={window:{},localStorage:{getItem:()=>raw},document:{getElementById:()=>null}};
 vm.runInNewContext(out['link.js'],context);
 return context.window.forgeBike();
}
test('garage loads valid saved IDs, defaults to the unchanged bike for invalid values',()=>{
 for(let i=0;i<3;i++)assert.equal(run(String(i)),i);
 for(const raw of [null,undefined,'','3','-1','01','NaN'])assert.equal(run(raw),2);
});
test('garage illustrations show unique models and the expected adjustments',()=>{
 const arts=garage.bikes.map((bike,i)=>garage.illustration(i,bike));
 assert.deepEqual(garage.bikes.map(b=>b.slice(5,8)),[
  ['+0.65','-0.0025','+0.0001'],['−1.00','-0.0102','+0.0001'],['0.00','0.000','0.0000']
 ]);
 for(const [i,art] of arts.entries()){
  assert.ok(art.includes(garage.bikes[i][1]));
  assert.doesNotMatch(art,/undefined|NaN|Infinity/);
  assert.equal((art.match(/<circle r="56"/g)||[]).length,2);
 }
});
