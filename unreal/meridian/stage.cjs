// Layer the new renderer on Apex. Keep the two hosts and mutable ride data isolated.
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'../..'),out=path.join(root,'out')
const apex=path.join(out,'Apex90'),target=path.join(out,'Meridian')
const saved=path.join(target,'Saved'),runtime=path.join(out,'MeridianRuntime')
function link(from,to){
 if(fs.existsSync(to)){
  if(fs.statSync(from,{bigint:true}).ino!==fs.statSync(to,{bigint:true}).ino)throw Error('Conflicting file '+to)
  return
 }
 fs.linkSync(from,to)
}
function change(file,fn){
 let s=fs.readFileSync(file,'utf8').replaceAll('\r','')
 fn((a,b)=>{if(s.split(a).length!==2)throw Error('Unexpected '+file+' near '+a);s=s.replace(a,()=>b)})
 fs.writeFileSync(file,s)
}
function stage(){
 for(const d of [saved,runtime])fs.mkdirSync(d,{recursive:true})
 for(const f of ['Source','Config','Pass.uproject'])fs.cpSync(path.join(apex,f),path.join(target,f),{recursive:true})
 for(const f of ['earth.rgb','peninsula.bin','athlete.bin','palm.bin','pine.bin'])
  link(path.join(apex,'Saved',f),path.join(saved,f))
 if(!fs.existsSync(path.join(saved,'streets.bin')))link(path.join(apex,'Saved/streets.bin'),path.join(saved,'streets.bin'))
 for(const f of ['host.cjs','track.cjs','motion.cjs','survey.cjs','builder.cjs','region.py'])
  fs.copyFileSync(path.join(out,'ApexRuntime',f),path.join(runtime,f))
 change(path.join(runtime,'host.cjs'),edit=>{
  edit('Win64/PassClear.exe','Win64/PassMeridian.exe')
  edit('../apex-client/','../meridian-client/')
 })
 change(path.join(runtime,'track.cjs'),edit=>edit('../Apex90','../Meridian'))
 const source=path.join(target,'Source/Pass')
 const cpp=(file,fn)=>change(path.join(source,file),fn)
 const asset=file=>fs.copyFileSync(path.join(__dirname,file),path.join(source,file))
 fs.copyFileSync(path.join(__dirname,'survey.cjs'),path.join(runtime,'layers.cjs'))
 change(path.join(runtime,'track.cjs'),edit=>edit("require('./survey.cjs')(encode,track)","require('./layers.cjs').extend(require('./survey.cjs'))(encode,track)"))
 for(const f of ['Meridian.h','Furniture.inl','Route.inl'])asset(f)
 cpp('Road.h',edit=>{
  edit('#include "Corridor.h"','#include "Corridor.h"\n#include "Meridian.h"')
  edit('struct FPassRoad {','struct FPassRoad {\n TSharedPtr<FMeridianMap,ESPMode::ThreadSafe> AtlasLayer=MakeShared<FMeridianMap,ESPMode::ThreadSafe>();')
 })
 cpp('CoastMode.cpp',edit=>{
  edit('Data.Num()>2392028','Data.Num()>2392060')
  edit('Data.Num()!=Header+16+2*NX*NY','(Data.Num()!=Header+16+2*NX*NY&&Data.Num()!=Header+48+2*NX*NY)')
  edit('   Course.Corridor=MakeShared','   #include "Route.inl"\n   Course.Corridor=MakeShared')
 })
 cpp('Peninsula.inl',edit=>{
  edit(' #include "Gantry.inl"',' #include "Gantry.inl"\n #include "Furniture.inl"')
  edit('0x545e69,Wear','Mapped.Gravel()?0x977c60:Arterial?0x4b545d:Developed?0x596068:0x545e69,Wear')
  edit('if(I%6==0)Strip(-.062','if(!Mapped.Gravel()&&I%6==0)Strip(-.062')
  edit('const bool Rail=Bank< -3.||Cover==4;', 'const bool Rail=Mapped.Bridge()||Bank< -3.||Cover==4;')
 })
 cpp('Uplands.inl',edit=>{
  edit(' Quad(A,B,D,E,Dye,Pond?1.:Shade);',[
   ' Quad(A,B,D,E,Dye,Pond?1.:Shade);',
   ' if(AtlasLayer->W&&!Pond)for(int J0=0;J0<4;J0++){',
   '  const int Idx=C.Num()-4+J0;',
   '  C[Idx]=AtlasLayer->Sample(V[Idx],C[Idx]);',
   ' }'
  ].join('\n'))
  edit(' SetSurface(1);Strip(-3.94,3.94,0,0,0x515d68);',' #include "Furniture.inl"\n SetSurface(1);Strip(-3.94,3.94,0,0,Mapped.Gravel()?0x977c60:Arterial?0x46505a:Developed?0x535d65:0x515d68);')
  edit('if(I%6==0)Strip(-.06','if(!Mapped.Gravel()&&I%6==0)Strip(-.06')
 })
 asset('Elevation.inl')
 asset('Groves.inl')
 cpp('Peninsula.inl',edit=>edit('const int FirstStation=', '#include "Groves.inl"\nconst int FirstStation='))
 cpp('CoastMode.cpp',edit=>edit('Course.Cape?Course.Earth.Get():nullptr','Course.Cape?Course.Earth.Get():&Course.AtlasLayer->Blocks'))
 cpp('Region.h',edit=>edit('  At=0;\n  if(!FFileHelper::LoadFileToArray(Raw,*(Path/TEXT("streets.bin"))))return;',[
  '  LoadStreets(Path/TEXT("streets.bin"));',
  ' }',
  ' void LoadStreets(const FString& Name){',
  '  const int64 BlockBytes=IFileManager::Get().FileSize(*Name);',
  '  TArray<uint8> Raw;int At=0;',
  '  auto Read=[&](){uint32 U;FMemory::Memcpy(&U,Raw.GetData()+At,4);At+=4;return U;};',
  '  auto Real=[&](){float X;FMemory::Memcpy(&X,Raw.GetData()+At,4);At+=4;return double(X);};',
  '  if(BlockBytes<12||BlockBytes>32000000||!FFileHelper::LoadFileToArray(Raw,*Name))return;'
 ].join('\n')))
 // Reuse the mapped street and balcony geometry on a 4 m regional grid.
 const blocks=fs.readFileSync(path.join(source,'Blocks.inl'),'utf8').replaceAll('\r','')
 const town=blocks.replaceAll('Earth->','AtlasLayer->Blocks.').replaceAll('HalfGrid','Half').replaceAll('Side','Span')
  .replaceAll('Cells[','MapCells[').replaceAll('.Vertex.Z','.P.Z')
  .replace('(P-Anchor)/8.','(P-Anchor)/4.').replace('return Ground(P);','return AtlasLayer->Hills(P,SurveyHeight(P,Height(Start)));')
  .replace('"Balconies.inl"','"TownBalconies.inl"')
 fs.writeFileSync(path.join(source,'Town.inl'),town)
 fs.writeFileSync(path.join(source,'TownBalconies.inl'),fs.readFileSync(path.join(source,'Balconies.inl'),'utf8').replaceAll('Span','FacadeSpan'))
 asset('Alpine.inl')
 cpp('Uplands.inl',edit=>{
  edit('Half=97,Span=','Half=122,Span=')
  edit('K<=89?526.+(K-79)*88.:1406.+(K-89)*710.', 'K<=102?526.+(K-79)*64.:1998.+(K-102)*260.')
  edit('double RoadHeight=0;','double RoadHeight=0,Ceiling=1.e8,FloorZ0=-1.e8;')
  edit(' const int A=Half+FMath::RoundToInt(X*.25),B=Half+FMath::RoundToInt(Y*.25);',[
   ' // Include the actual nonuniform outer rings when cutting road banks.',
   ' auto AxisIndex=[&](double V0){int Lo=0,Hi=Span;while(Lo<Hi){int Mid=(Lo+Hi)/2;if(Axis[Mid]<V0)Lo=Mid+1;else Hi=Mid;}return Lo;};',
   ' const int L=AxisIndex(X-88),R=AxisIndex(X+88),Low=AxisIndex(Y-88),High=AxisIndex(Y+88);'
  ].join('\n'))
  edit('int J=FMath::Max(0,B-22);J<=FMath::Min(Span-1,B+22);','int J=Low;J<High;')
  edit('int K=FMath::Max(0,A-22);K<=FMath::Min(Span-1,A+22);','int K=L;K<R;')
  edit('   if(D2<Cell.Distance){',[
   '   if(D2>7744.)continue;',
   '   if(Survey){',
   '    const double Fall=FMath::Max(0.,sqrt(D2)-9.);',
   '    const double Edge=Fall*(.54+.009*Fall);',
   '    Cell.Ceiling=FMath::Min(Cell.Ceiling,P.Z-1.5+Edge);',
   '    Cell.FloorZ0=FMath::Max(Cell.FloorZ0,P.Z-1.5-Edge);',
   '   }',
   '   if(D2<Cell.Distance){'
  ].join('\n'))
  edit(' const double Wild=SurveyHeight(', ' const double FallbackZ=SurveyHeight(')
  edit(' const double Bank=FMath::Max(0.,Distance-9.);',' const double Wild=AtlasLayer->Hills(FVector2D(X,Y),FallbackZ);\n const double Bank=FMath::Max(0.,Distance-9.);')
  edit(' const double Z=FMath::Lerp(Cell.RoadHeight-1.55+Delta,Wild,Blend*Blend*(3.-2.*Blend));',[
   ' // A continuous upper and lower envelope avoids saw teeth when the',
   ' // closest road changes at the bisector of two stacked hairpins.',
   ' const double EdgeWeight=Unit((Distance-12.)/72.);',
   ' const double Cut=FMath::Min(Cell.Ceiling,FMath::Max(Cell.FloorZ0,Wild));',
   ' const double Z=Survey?FMath::Lerp(Cut,Wild,EdgeWeight*EdgeWeight*(3.-2.*EdgeWeight))',
   '  :FMath::Lerp(Cell.RoadHeight-1.55+Delta,Wild,Blend*Blend*(3.-2.*Blend));'
  ].join('\n'))
  edit(' if(Habitat==2&&Normal.Z>', ' if(Habitat==2&&!AtlasLayer->Blocks.Bins.Contains(FEarthRegion::Cell(FVector2D(Middle)*.01))&&Normal.Z>')
  edit('// Roadbed and verge',[
   'if(Survey&&Path.Num()>1&&AtlasLayer->Blocks.Features.Num()){',
   ' const FVector2D Base=FVector2D(Origin)*.01;',
   ' auto Position=[](FVector2D P,double Z){return FVector(P,Z)*100;};',
   ' #include "Town.inl"',
   '}',
   '// Roadbed and verge'
  ].join('\n'))
  edit('  if(I%28==0){','  #include "Alpine.inl"\n  if(I%28==0){')

 })
 change(path.join(runtime,'host.cjs'),edit=>{
  edit('try{track.write(m)}','try{send(s,track.write(m))}')
  edit('Switchback Apex 9.0 is already open','A Switchback host is already open')
  edit("'-NoLiveCoding',","'-abslog='+path.join(track.project,'Saved','Meridian.log'),'-NoLiveCoding',")
 })
 change(path.join(runtime,'track.cjs'),edit=>edit("function write(track){fs.writeFileSync(path.join(saved,'track.bin'),require('./layers.cjs').extend(require('./survey.cjs'))(encode,track))}",[
  'function write(track){',
  " const b=require('./layers.cjs').extend(require('./survey.cjs'))(encode,track)",
  " fs.writeFileSync(path.join(saved,'track.bin'),b)",
  " const name=track.cape?'cape':track.survey?b.subarray(-32).toString('ascii'):null",
  " const has=file=>!!name&&(fs.statSync(path.join(saved,file),{throwIfNoEntry:false})?.size||0)>0",
  " return {type:'meridian',satellite:has(track.cape?'earth.rgb':name+'.rgb'),roads:has(name+'.ways')}",
  '}'
 ].join('\n')))
 change(path.join(runtime,'region.py'),edit=>{
  edit('sys.argv[1:]','sys.argv[1:5]')
  edit('print(json.dumps(pack,',[
  "sys.path.insert(0, str(root / 'unreal/meridian'))",
  "try:",
  "    from elevation import relief",
  "    relief(pack, root / 'out/Meridian/Saved')",
  "except Exception:",
  "    print('Buffered relief unavailable', flush=True)",
  "try:",
  "    from imagery import paint",
  "    paint(pack, root / 'out/Meridian/Saved')",
  "    print('Colour ready', flush=True)",
  "except Exception:",
  "    print('Colour unavailable', flush=True)",
  "if '--streets' in sys.argv[5:]:",
  "    try:",
  "        from download import regional",
  "        regional(pack)",
  "        print('Roads ready', flush=True)",
  "    except Exception:",
  "        print('Roads unavailable', flush=True)",
  "print(json.dumps(pack,"
 ].join('\n'))
 })
 change(path.join(runtime,'builder.cjs'),edit=>{
  edit('...m.bounds.map(String)]',"...m.bounds.map(String),...(m.streets===true?['--streets']:[])]")
  edit('return reply({pack})',"return reply({pack,colour:text.includes('Colour ready'),streets:text.includes('Roads ready')})")
 })
 const launch=fs.readFileSync(path.join(root,'unreal/apex/Launch.cmd'),'utf8')
 fs.writeFileSync(path.join(runtime,'Launch.cmd'),launch.replaceAll('ApexRuntime','MeridianRuntime').replaceAll('Apex 9.0','Meridian 10.0'))
}
if(require.main===module)stage()
module.exports={stage,change,target,runtime,saved}
