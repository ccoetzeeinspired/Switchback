// The old release remains runnable throughout staging and cooking.
const fs=require('node:fs'),path=require('node:path')
const {out,root,project:base,read,save,edit}=require('../roadside/stage.cjs')
const project=path.join(out,'Landscapes')
function stage(warm=false){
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
 for(const folder of ['Scans','Field']){
  for(const file of fs.readdirSync(path.join(base,folder),{recursive:true})){
   if(!/\.(jpg|fbx|json)$/i.test(file))continue
   const a=path.join(base,folder,file),b=path.join(project,folder,file)
   if(!fs.statSync(a).isFile())continue
   fs.mkdirSync(path.dirname(b),{recursive:true})
   if(!fs.existsSync(b)){try{fs.linkSync(a,b)}catch{fs.copyFileSync(a,b,fs.constants.COPYFILE_EXCL)}}
   else if(!fs.readFileSync(a).equals(fs.readFileSync(b)))throw Error('Different cached input '+file)
  }
 }
 if(!warm)apply(files)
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
 const field='ShadersAtlas/field.py',setup=files.get(field)
 const loop=setup.slice(setup.indexOf('for species, row in library_index.items():'))
 files.set(field,setup+'\nfield = source.parent / "Canopy"\nlibrary_index = json.loads((field / "index.json").read_text())\nprototypes = json.loads((field / "models.json").read_text())\n'+
  loop.replace('10 < max(extent.x, extent.y) < 62 or not 2 < extent.z < 140','20 < max(extent.x, extent.y) < 1300 or not 40 < extent.z < 1200'))
 update(field,['    output(shade, "", props.MP_BASE_COLOR)',get('light.py.in').trimEnd()+'\n    output(shade, "", props.MP_BASE_COLOR)'],
  ['        output(samples["Cut"], "R", props.MP_OPACITY_MASK)',get('fade.py.in').trimEnd()])
 change('Field.h',['// All models have a 1 m maximum footprint diameter around their origin.','// Slots 0 through 11 have unit-diameter footprints. Trees use physical metres.'],
  ['Count=12;','Count=24;\n int Trees=0;'],[' void Plant(',get('tree.inl')+'\n void Plant('])
 change('Nursery.inl',['Limit=Large?', 'Limit=Variety>=12?34800:Large?'])
 change('Scatter.inl',['int32 Planted=0;', 'UE_LOG(LogTemp,Display,TEXT("Landscapes tile %d trees %d"),Chunk,Pending->StationPlants.Trees);\nint32 Planted=0;'])
 block('Groves.inl',' const double TallM=', '\n}', ' const int LsPair=GeoSeed%7<2?22:20;\n StationPlants.Tree(Corridor.Get(),LsPair,RootPos,GroveRandom.FRandRange(6.1f,14.f),GroveRandom.FRand()*360.,GroveRandom.FRandRange(.73f,1.f));')
 block('Peninsula.inl','auto Crown=', '#include "Groves.inl"')
 block('Peninsula.inl','  // Coastal rocks, low', '\n }\n From=To;',
  '  if(!GeoAtlantic&&I%20==14&&!Mapped.Bridge()){\n   const int LsKind=Scatter.FRand()<.38f?14:12;\n   const double LsHigh=Scatter.FRandRange(7.3f,11.4f);\n   StationPlants.Tree(Corridor.Get(),LsKind,Local(0,7.35,-.08),LsHigh,Scatter.FRand()*360.,Scatter.FRandRange(.63f,.80f));\n  }')
 files.set(src+'Palm.inl','if(Urban&&Close&&GeoAtlantic&&I%24==0&&!Mapped.Bridge()){\n StationPlants.Tree(Corridor.Get(),16,Local(0,6.65,.05),9.1+1.3*sin(I*.043+S),I*37.+S*65.,.89);\n}\n')
 change('Cape.inl',['I%24==0&&Earth->Tri.Num()','I%24==0&&!Mapped.Bridge()'])
 block('Granite.inl','  const double TreeHeight=','\n }\n SetSurface(0);\n}',[
 '  // Interpolate the same bank triangle that the tree stands on.',
 '  const FVector LsBase=FMath::Lerp(From.At(5*Y,-.055),Rim(From,I,1,GroundHere),.43);',
 '  StationPlants.Tree(Corridor.Get(),12,LsBase,Rand(6.4,10.4),Rand(-180.,180.),Rand(.56,.87));'].join('\n'))
 for(const f of ['Furniture.inl','InlandFurniture.inl']){
  block(f,'   Box(0,0,-1.5,.24,.25,5.,0x5a4532);','\n  }\n }\n SetSurface(0);',
    '   StationPlants.Tree(Corridor.Get(),14,P0(0,0,.02),8.+1.32*sin(I*.39+S0),I*51.+S0*37.,.65);')
 }
 block('Uplands.inl','auto Fir=', 'for(int J=0;J<Span-1;J++)')
 block('Uplands.inl',' // Reserve imported, coloured','\n}\nif(Survey&&Path.Num()',[
 ' // Thin forest interiors deterministically. Keep individual low boughs clear of the road.',
 ' if((uint32(SX)*5689u ^ uint32(SY)*907u)%5>=2)continue;',
 ' const int LsKind=Broad?(Rand.FRand()<.45f?20:22):18;',
 ' StationPlants.Tree(Corridor.Get(),LsKind,Root,H,Rand.FRand()*360.,Rand.FRandRange(.69f,.93f));'].join('\n'))
 files.set(src+'Relief.inl',get('relief.inl'))
 change('Road.cpp',[' if(Cape){\n  #include "Peninsula.inl"',' #include "Relief.inl"\n if(Cape){\n  #include "Peninsula.inl"'])
 change('Peninsula.inl',['HalfGrid=104','HalfGrid=177'],
  ['K<=76?416.+(K-Inner)*24.:K<=88?992.+(K-76)*96.:2144.+(K-88)*552.','FLandscape::CapeAxis(K)'])
 block('Peninsula.inl','auto BlendTone=', '#include "Blocks.inl"',get('hills.inl')+'\n')
 change('Uplands.inl',['Half=122','Half=154'],
  ['K<=79?256.+(K-Core)*18.:K<=102?526.+(K-79)*64.:1998.+(K-102)*260.', 'FLandscape::InlandAxis(K)'],
  ['for(int J=0;J<Span-1;J++)for(int K=0;K<Span-1;K++){',[
   'const int LsStart=LsRelief(Span,37,[&](int LsId){return MapCells[LsId].P;},[](int){return FColor::Black;});',
   'for(int J=0;J<Span-1;J++)for(int K=0;K<Span-1;K++){'].join('\n')])
 block('Uplands.inl',' SetSurface(Material);',' // Clearance is squared',[
  ' auto LsPaintAt=[&](int LsId){',
  '  auto LsLinear=[](int Ch){return uint8((Ch&255)*(Ch&255)/255);};',
  '  FColor LsHue(LsLinear(Dye>>16),LsLinear(Dye>>8),LsLinear(Dye));',
  '  return AtlasLayer->W&&!Pond?AtlasLayer->Sample(V[LsId],LsHue):LsHue;',
  ' };',
  ' const int LsCorner=LsStart+N;',
  ' C[LsCorner]=LsPaintAt(LsCorner);',
  ' if(K==Span-2)C[LsCorner+1]=LsPaintAt(LsCorner+1);',
  ' if(J==Span-2)C[LsCorner+Span]=LsPaintAt(LsCorner+Span);',
  ' if(K==Span-2&&J==Span-2)C[LsCorner+Span+1]=LsPaintAt(LsCorner+Span+1);',
  ' if(Pond||Material==0){SetSurface(Material);Quad(A,B,D,E,Dye,Pond?1.:Shade);}',
  ' else LsFace(LsCorner,Span);',
  ''].join('\n'))
 files.set(src+'Street.inl',get('street.inl'))
 for(const f of ['Blocks.inl','Town.inl']){
  change(f,['   SetSurface(10);',[
   '   const int LsStyle=B.Size>24.?2+ID%2:ID%4;',
   '   SetSurface(38+LsStyle);'].join('\n')],
   ['   UV[UV.Num()-4].Y=UV[UV.Num()-3].Y=-10.;',[
    '   const double LsBays=FMath::Clamp(FMath::RoundToInt((Q-P).Size()/3.35),1,64);',
    '   UV[UV.Num()-3].X+=LsBays/160.;UV[UV.Num()-2].X+=LsBays/160.;',
    '   UV[UV.Num()-4].Y=UV[UV.Num()-3].Y=-10.;'].join('\n')])
 }
 for(const f of ['Balconies.inl','TownBalconies.inl']){
  change(f,['const double Balcony=ID%4==0?.32:1.05;', 'const double Balcony=LsStyle==2?.16:LsStyle==3?.066:ID%4==0?.32:1.05;'],
   ['.24,B.Size+.05,Trim);','.24,B.Size+.05,Trim);\n SetSurface(42);'],
   ['2.72,0x243e49);','2.72,0x243e49);\n SetSurface(0);\n #include "Street.inl"'])
 }
 const surface='ShadersAtlas/surface.hlsl'
 const shader=files.get(surface)
 update(surface,['[branch] if(layer==5){',get('slope.hlsl')+'\n[branch] if(layer==5){'],
  [shader.slice(shader.indexOf('if(layer==10){'),shader.indexOf('if(layer==13)')),get('facade.hlsl')+'\n'])
 files.set(src+'Landscape.h',get('Landscape.h'))
 files.set(src+'Bank.inl',get('bank.inl'))
 change('Field.h',['#include "Habitat.h"','#include "Habitat.h"\n#include "Landscape.h"'])
 for(const f of ['Blocks.inl','Town.inl']){
  change(f,['if(RoadNear(P,Height0)<4.3&&RoadNear(Q,Height0)<4.3)continue;',
   'const double LsP=RoadNear(P,Height0),LsQ=RoadNear(Q,Height0);\n     if(!FLandscape::DrawStreet(LsP,LsQ,B.Size,(Q-P).Size()))continue;'])
 }
 change('Peninsula.inl',['   Left=NextLeft;Right=NextRight;', '   #include "Bank.inl"\n   Left=NextLeft;Right=NextRight;'],
  ['   else Z+=.44*sin(X*.32+L*2)+.19*cos(X*2);',[
   '   else {',
   '    const double LsWobble=.18*sin(X*.32+L*2)+.07*cos(X*1.44);',
   '    Z=FMath::Lerp(BaseZ-.08,Z+LsWobble,L==1?.37:L==2?.83:1.);',
   '    if(L==1)Z=FMath::Min(Z,BaseZ+.05);',
   '   }'].join('\n')],
  ['  SetSurface(Bank>4?2:5);','  SetSurface(Bank>4?2:6);'],
  ['const uint32 Tone=Bank>4?(L%2?0xab896f:0xb59b7e):Urban?0xbcae91:Cover==1?0x5f7646:0x939956;', 'const uint32 Tone=Bank>4?(L%2?0xab896f:0xb59b7e):Urban&&!Rail?0x9d926e:Cover==1?0x5f7646:0x839152;'])
 block('Granite.inl',' // Clipped rings form asymmetric granite',' auto BendTips=')
 change('Groves.inl',['int GroveBudget=360;','int GroveBudget=340;'],
  ['if(Cells[N0].Cover!=1)continue;','const bool LsForest=Cells[N0].Cover==1;\n if(!LsForest&&Cells[N0].Cover!=0&&Cells[N0].Cover!=7)continue;'],
  ['if(GeoSeed%3!=1||G0.Z<50', 'if((LsForest?GeoSeed%3!=1:GeoSeed%21!=2)||G0.Z<50'])
 update(surface,['float fog=min(.989,','if(layer==36||layer==37)strength*=.74+.26*max(rain,mist);\nfloat fog=min(.989,'])
 change('Promenade.inl',['Ribbon(5.81,8.70,.145,.145,0x72934d);','SetSurface(6);\nRibbon(5.81,8.70,.145,.145,0x72934d);\nSetSurface(5);'])
}
if(require.main===module)stage(process.argv.includes('--warm'))
module.exports={out,root,base,project,read,save,edit,stage}
