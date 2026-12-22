const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const land=require('./land.cjs');
const survey=require('../odyssey/survey.cjs');
const profile=require('../odyssey/projection.js');
const {encode}=require('../track.cjs');
const read=file=>fs.readFileSync(path.resolve(__dirname,'../..',file),'utf8').replace(/\r/g,'');
const inland=read('unreal/odyssey/Uplands.inl');
function extend(body){
 let result;
 const file='demo/Source/Pass/Uplands.inl';
 land({dest:'demo/',read:f=>f===file?body:read(f),save:(f,data)=>{
  assert.equal(f,file);
  result=data;
 }});
 return result;
}
test('landscape overlay leaves the roadbed, heights and projection unchanged',()=>{
 const result=extend(inland);
 assert.ok(result.startsWith(inland.slice(0,inland.indexOf(' const bool Wood='))));
 assert.ok(result.endsWith(inland.slice(inland.indexOf('// Roadbed'))));
 assert.match(result,/Habitat<0\?/);
 assert.match(result,/Clearance<144\.\)continue/);
 assert.match(result,/Clearance>324\./);
 assert.throws(()=>extend(result),/generator changed/);
});
test('all eight WorldCover classes survive the companion and host in row-major order',()=>{
 const data=Uint16Array.from({length:8},(_,i)=>(i<<13)|(512+350+i));
 const reg={name:'Fixture',cols:4,rows:2,width:400,height:200,data,contains:()=>true,project:p=>p};
 const payload=profile({len:300,coords:[[50,50],[350,50]],heights:[350,353]},[reg]);
 const encoded=survey(encode,payload);
 const result=extend(inland);
 assert.match(result,/Row\*SurveyCols\+Col\]>>13/);
 for(let i=0;i<8;i++){
  const word=encoded.readUInt16LE(12+12*payload.z.length+16+i*2);
  assert.equal(word>>13,i);
  assert.equal((word&8191)-512,350+i);
  assert.ok(result.includes('case '+i+':'));
 }
});
