// The old release remains runnable throughout staging and cooking.
const fs=require('node:fs'),path=require('node:path')
const {out,root,project:base,read,save,edit}=require('../landscapes/stage.cjs')
const project=path.join(out,'Atmosphere')
function stage(warm=false){overlay(base,project,warm?null:apply)}
function overlay(base,project,patch){
 const files=new Map()
 for(const dir of ['Source','Config','ShadersAtlas']){
  for(const name of fs.readdirSync(path.join(base,dir),{recursive:true})){
   const file=path.join(base,dir,name)
   if(fs.statSync(file).isFile()&&!name.includes('__pycache__'))files.set((dir+'/'+name).replaceAll('\\','/'),read(file))
  }
 }
 files.set('Pass.uproject',read(path.join(base,'Pass.uproject')))
 fs.mkdirSync(path.join(project,'Content/Pass'),{recursive:true})
 // Only link immutable input data. Cooked packages and settings are private.
 for(const folder of ['Scans','Field','Canopy']){
  for(const file of fs.readdirSync(path.join(base,folder),{recursive:true})){
   if(!/\.(jpg|fbx|json)$/i.test(file))continue
   const a=path.join(base,folder,file),b=path.join(project,folder,file)
   if(!fs.statSync(a).isFile())continue
   fs.mkdirSync(path.dirname(b),{recursive:true})
   if(!fs.existsSync(b)){try{fs.linkSync(a,b)}catch{fs.copyFileSync(a,b,fs.constants.COPYFILE_EXCL)}}
   else if(!fs.readFileSync(a).equals(fs.readFileSync(b)))throw Error('Different cached input '+file)
  }
 }
 if(patch)patch(files)
 for(const [name,s] of files)save(path.join(project,name),s)
}
function apply(files){
 const src='Source/Pass/',get=f=>read(path.join(__dirname,f))
 const update=(f,...steps)=>files.set(f,steps.reduce((s,[a,b])=>edit(s,a,b),files.get(f)))
 const change=(f,...steps)=>update(src+f,...steps)
 const block=(f,a,b,value='')=>{
  const s=files.get(src+f),lo=s.indexOf(a),hi=s.indexOf(b,lo+1)
  if(lo<0||hi<0)throw Error('Missing block '+f+' '+a)
  change(f,[s.slice(lo,hi),value])
 }
 files.set(src+'Sun.inl',get('sun.inl'))
 block('Atmosphere.cpp','// A camera-centred sky','void ACoastMode::Precipitation',get('dome.inl')+'\n')
 change('CoastMode.h',[' float Daylight=0,Clouds=0;',' float Daylight=0,Clouds=0;\n bool EconomySky=false;'])
 change('CoastMode.cpp',[' MakeSky();Illuminate();',' EconomySky=FParse::Param(FCommandLine::Get(),TEXT("Eco"));\n MakeSky();Illuminate();'],
  [' if(FParse::Param(FCommandLine::Get(),TEXT("Eco"))){',' if(EconomySky){'],
  [' Atmosphere->SetWorldLocation(Eye);',[
   ' Atmosphere->SetWorldLocation(Eye);',
   ' const FLinearColor CloudOrigin(float(Eye.X*.01),float(Eye.Y*.01),float(Eye.Z*.01),1.f);',
   ' for(auto* Mat:{GroundPaint,SkyPaint})if(Mat)Mat->SetVectorParameterValue(TEXT("CloudFrame"),CloudOrigin);'].join('\n')])
 // Sea, shore ribbons and secondary water use separate layer keys. The
 // camera-centred mesh covers the horizon. Positions stay in projected metres.
 change('Coast.inl',[' SetSurface(4);',' SetSurface(44);'],
  ['WeatherMode==2?1.32:WeatherMode==1?.59:1.','1.'],
  ['Tide+SwellAt(P)','Tide'],['Tide+.085+SwellAt(XY)','Tide+.068'],
  [' int FoamLeft=3600;',' SetSurface(45);\n int FoamLeft=3600;'])
 block('Coast.inl',' auto SwellAt=', ' // The inner lattice')
 block('Coast.inl',' // Sparse elongated tips',' SetSurface(45);',' const int GX=FMath::FloorToInt(Base.X/72.),GY=FMath::FloorToInt(Base.Y/72.);\n')
 const materials='ShadersAtlas/materials.py'
 update(materials,['palette=make("M_Palette")',get('atlas.py.in')+'\npalette=make("M_Palette")'],
  ['("SunVector",u.MaterialExpressionVectorParameter)','("SunVector",u.MaterialExpressionVectorParameter),\n        ("CloudFrame",u.MaterialExpressionVectorParameter)'],
  ['    inputs=[]','    else:\n        nodes.append(("Vapour", u.MaterialExpressionTextureObject))\n    inputs=[]'])
 files.set(src+'Cut.inl',get('cut.inl'))
 change('Peninsula.inl',['FVector Vertex;int Cover;','FVector Vertex;int Cover;double Trim=1.e6;'],
  ['   if(Z<=(RoadZ-1.6)*100)continue;\n',''],
  ['   if(D2>20736.)continue;', '   if(D2>20736.)continue;\n   if(D2<2500.)Cells[B*Side+A].Trim=FMath::Min(Cells[B*Side+A].Trim,sqrt(D2));\n   if(Z<=(RoadZ-1.6)*100)continue;'],
  ['const uint32 LandTones[]=', '#include "Cut.inl"\nconst uint32 LandTones[]='])
 change('Coast.inl',['19,600 sea cells + 3,969 glints','26,896 sea cells'],
  ['SeaHalf=70','SeaHalf=82'],
  ['double R=K<=42?8.*K:K<=54?336.+24.*(K-42):\n   K<=60?624.+96.*(K-54):K<=64?1200.+384.*(K-60):\n   K<=68?2736.+1536.*(K-64):8880.+6144.*(K-68);',
   'const double R=K<=52?8.*K:K<=64?416.+16.*(K-52):K<=72?608.+64.*(K-64):\n   K<=77?1120.+384.*(K-72):K<=80?3040.+1536.*(K-77):7648.+6144.*(K-80);'])
 const sh='ShadersAtlas/',scene=sh+'surface.hlsl'
 const shader=files.get(scene)
 files.set(sh+'noise.hlsl',files.get(sh+'noise.hlsl')+'\n'+get('air.hlsl'))
 files.set(sh+'sky.hlsl',get('sky.hlsl'))
 update(scene,[shader.slice(shader.indexOf('[branch] if(layer==4){'),shader.indexOf('// UV.y selects the finish')),get('water.hlsl')+'\n'],
  [shader.slice(shader.indexOf('float cloudShade=')),get('depth.hlsl')])
 const wind=sh+'wind.hlsl'
 files.set(wind,get('swell.hlsl')+'\n'+files.get(wind))
 const inputList='("Seconds","Surface","PositionCm","Climate")'
 if(files.get(materials).split(inputList).length!==3)throw Error('Unexpected vertex graph')
 files.set(materials,files.get(materials).replaceAll(inputList,'("Seconds","Surface","PositionCm","Climate","CloudFrame")'))
 const slopeEnd=' normalWS=normalize(N+bump-N*dot(bump,N));'
 update(scene,[slopeEnd,get('scree.hlsl')+'\n'+slopeEnd])
}
if(require.main===module)stage(process.argv.includes('--warm'))
module.exports={out,root,base,project,read,save,edit,stage,overlay}
