// Build next to Tarmac. This project has its own cook, host, logs and track.
const path=require('node:path'),fs=require('node:fs')
const {root,out,project:base,save,read,edit}=require('../tarmac/stage.cjs')
const project=path.join(out,'Roadside')
function stage(warm=false){
 const files=new Map()
 for(const dir of ['Source','Config','ShadersAtlas']){
  for(const name of fs.readdirSync(path.join(base,dir),{recursive:true})){
   const src=path.join(base,dir,name)
   if(fs.statSync(src).isFile()&&!name.includes('__pycache__'))files.set((dir+'/'+name).replaceAll('\\','/'),read(src))
  }
 }
 files.set('Pass.uproject',read(path.join(base,'Pass.uproject')))
 fs.mkdirSync(path.join(project,'Content/Pass'),{recursive:true})
 // Cook from the original JPG sources, without making a second source cache.
 const scans=path.join(base,'Scans')
 fs.mkdirSync(path.join(project,'Scans'),{recursive:true})
 for(const name of Object.keys(JSON.parse(read(path.join(scans,'maps.json')))).map(k=>k+'.jpg').concat('maps.json')){
  const a=path.join(scans,name),b=path.join(project,'Scans',name)
  if(!fs.existsSync(b))fs.linkSync(a,b)
  else if(!fs.readFileSync(a).equals(fs.readFileSync(b)))throw Error('Stale Tarmac scan '+name)
 }
 if(!warm)apply(files)
 for(const [name,s] of files)save(path.join(project,name),s)
}
function apply(files){
 const local=f=>read(path.join(__dirname,f))
 const src='Source/Pass/'
 const update=(f,...changes)=>files.set(f,changes.reduce((s,[a,b])=>edit(s,a,b),files.get(f)))
 files.set('ShadersAtlas/field.py',local('field.py'))
 update('ShadersAtlas/materials.py',['palette=make("M_Palette")',
  'exec(compile((source/"field.py").read_text(),str(source/"field.py"),"exec"))\npalette=make("M_Palette")'])

 for(const n of ['Field.h','Habitat.h','Setback.h','Apex.inl','Apron.inl','Bench.inl','Nursery.inl','Scatter.inl','Plant.inl','Shoulder.inl','Global.inl','Cape.inl','Verge.inl'])files.set(src+n,local(n))
 const change=(name,...steps)=>update(src+name,...steps)
 const block=(file,first,until,withText='')=>{
  const text=files.get(src+file),start=text.indexOf(first),end=text.indexOf(until,start+1)
  if(start<0||end<0)throw Error('Missing block in '+file+' '+first)
  change(file,[text.slice(start,end),withText])
 }
 change('Road.h',['#include "Corridor.h"','#include "Field.h"'],
  ['struct FPassTerrain : FPassRoad {','struct FPassTerrain : FPassRoad {\n FFieldPatch StationPlants;'])
 change('CoastMode.h',[' int LastShot=-1;',' TArray<class UInstancedStaticMeshComponent*> FieldMeshes;\n int LastShot=-1;'])
 change('CoastMode.cpp',['#include "CoastMode.h"','#include "CoastMode.h"\n#include "Engine/StaticMesh.h"\n#include "Components/InstancedStaticMeshComponent.h"'],
  [' Land->RegisterComponent();',' Land->RegisterComponent();\n #include "Nursery.inl"'],
  [' KeyLight->RegisterComponent();',' KeyLight->ContactShadowLengthInWS=true;\n KeyLight->ContactShadowLength=12.f;\n KeyLight->RegisterComponent();'],
  [' StreamLand();\n FVector Eye',' StreamLand();\n // Hold the last populated scene across a seek until its replacement is ready.\n if(Chunk<0||FMath::Abs(Chunk-int(Station/128))>1){LastShot=-1;return;}\n FVector Eye'],
  ['Pending->C,{},false);','Pending->C,{},false);\n   #include "Scatter.inl"'])
 change('View.inl',['#include "Contact.inl"','#include "Contact.inl"\n#include "Verge.inl"'])
 block('Peninsula.inl','  if(Rail){\n   Strip(4.24','  const bool GeoAtlantic=')
 change('Peninsula.inl',['  #include "Geo.inl"','  #include "Cape.inl"\n  #include "Geo.inl"'])
 block('Geo.inl',' if(Chappies&&Rail){',' if(Chappies&&Close')
 block('Geo.inl','  Strip(4.36*Y','  if(!HasCity')
 block('Granite.inl',' const double Power=','  Panel(.85,4.48',' if(!Rail&&I%48==0){\n')
 block('Granite.inl',' if(!CrowdStation){',' if(CapeCut){\n  #include "Proteas.inl"',' if(!CrowdStation){\n')
 change('Uplands.inl',['  #include "Alpine.inl"\n  if(I%28==0){','  #include "Global.inl"\n  if(I%28==0&&!RsSite.Paved&&!RsSite.Retain&&!RsSite.Beam){'])
 block('Uplands.inl','  FRandomStream R(I*197+S*31);','\n }\n}')
 change('Road.cpp',['#include "Road.h"','#include "Road.h"\n#include "Setback.h"'])
 files.set(src+'InlandDeck.inl',edit(files.get(src+'Paving.inl'),
  ' Strip(A,B,Camber(A),Camber(B),PavingTag);',' #include "Apex.inl"\n Strip(A,B,Camber(A),Camber(B),PavingTag);'))
 change('Uplands.inl',
  [' #include "Paving.inl"', ' #include "InlandDeck.inl"'],
  ['// Roadbed and verge','#include "Bench.inl"\n// Roadbed and verge'],
  [' #include "Furniture.inl"', ' #include "InlandFurniture.inl"'],
  [' auto Strip=[&]', ' const FSetback RsBeginLimits=RsEndLimits;\n RsEndLimits=RsSetbackAt(I+2);\n auto Strip=[&]'],
  ['Quad(Point(I,A,Z),Point(I+2,A,Z),Point(I+2,B,W),Point(I,B,W),Hex);',
   'Quad(Point(I,RsBeginLimits.Offset(A),Z),Point(I+2,RsEndLimits.Offset(A),Z),Point(I+2,RsEndLimits.Offset(B),W),Point(I,RsBeginLimits.Offset(B),W),Hex);'])
 files.set(src+'InlandFurniture.inl',edit(files.get(src+'Furniture.inl'),
  'for(int K:{-1,1}){','for(int K:{-1,1}){\n   if(FMath::Min(RsBeginLimits.Limit(K),RsEndLimits.Limit(K))<5.53)continue;'))
 block('Uplands.inl','  Strip(5.3*S,8.6*S','  #include "Global.inl"','  #include "Apron.inl"\n')
 update('ShadersAtlas/surface.hlsl',['[branch] if(layer==3){',local('shoulder.hlsl')+'\n[branch] if(layer==3){'])
}
if(require.main===module)stage(process.argv.includes('--warm'))
module.exports={stage,root,out,project,base,read,save,edit}
