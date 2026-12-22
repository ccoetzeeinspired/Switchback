const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const test=require('node:test'),world=require('./world.cjs');
const source=fs.readFileSync(path.join(__dirname,'../Source/Pass/Road.cpp'),'utf8').replace(/\r/g,'');
const prefix='if(Cape){\n  #include "Peninsula.inl"\n  return;\n }\n';
const base='Source/Pass/';
function stage(road){
 const files={};
 world({dest:'',read:f=>f===base+'Road.cpp'?road:fs.readFileSync(path.join(__dirname,'../..',f),'utf8'),save:(f,s)=>{files[f]=s}});
 return files;
}
test('Inland overlay preserves Cape and removes fixed coastal fallback',()=>{
 const cut=source.indexOf(' auto Sky=[&]');
 assert.ok(cut>0);
 const files=stage(prefix+source.slice(cut));
 assert.equal(files[base+'Road.cpp'],prefix+' #include "Uplands.inl"\n}\n');
 const inland=files[base+'Uplands.inl'];
 assert.match(inland,/SurveyHeight\(FVector2D\(X,Y\)/);
 assert.doesNotMatch(inland,/Cape|Peninsula|SeaLon|FRandomStream Sea/);
});
test('Unexpected source layout fails without replacing regional geometry',()=>{
 assert.throws(()=>stage(' auto Sky=[&]'),/fallback changed/);
 assert.throws(()=>stage(prefix+' return;'),/fallback changed/);
});
