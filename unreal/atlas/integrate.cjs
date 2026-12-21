module.exports=ctx=>{
 const {dest,read,save,overlay}=ctx;
 require('../horizon/integrate.cjs')(ctx);
 const file=f=>'Source/Pass/'+f;
 const patch=(f,a,b)=>overlay(file(f),a,b);
 const asset=f=>read('unreal/atlas/'+f);
 patch('View.inl','View->GetCameraComponent()->SetFieldOfView',asset('Orbit.inl')+'\nView->GetCameraComponent()->SetFieldOfView');
 for(const f of ['Geo.inl','Riders.inl'])save(dest+file(f),asset(f));
 const peninsula=read(dest+file('Peninsula.inl'));
 const a=peninsula.indexOf('  if(Urban){\n   // Pavement'),b=peninsula.indexOf('  #include "Granite.inl"');
 if(a<0||b<a)throw Error('Cape overlay no longer matches');
 patch('Peninsula.inl',peninsula.slice(a,b),'  #include "Geo.inl"\n');
 patch('CoastMode.h',' float Daylight=', ' float RiderHeight=175,RiderMass=75;\n float Daylight=');
 patch('CoastMode.cpp','uint32 Jersey;} P;','uint32 Jersey;float HeightCm,MassKg;} P;');
 patch('CoastMode.cpp','sizeof(FPacket)==192','sizeof(FPacket)==200');
 patch('CoastMode.cpp','  RiderRPM=P.Rpm;',`  if(P.HeightCm>=110&&P.HeightCm<=240&&P.MassKg>=25&&P.MassKg<=220){
   RiderHeight=P.HeightCm;RiderMass=P.MassKg;
  }
  RiderRPM=P.Rpm;`);
 // Immutable after load. All asynchronous road tiles share the same regional grid.
 patch('Road.h','TArray<uint16> Grid;', 'TSharedPtr<TArray<uint16>,ESPMode::ThreadSafe> Grid=MakeShared<TArray<uint16>,ESPMode::ThreadSafe>();');
 patch('Road.cpp','Grid[I]','(*Grid)[I]');
 patch('Road.cpp','Grid[J]>>13','(*Grid)[J]>>13');
 patch('Road.cpp','Grid[J]&8191','(*Grid)[J]&8191');
 for(const op of ['SetNum','GetData','Num'])patch('CoastMode.cpp','Course.Grid.'+op,'Course.Grid->'+op);
 patch('CoastMode.cpp','Course.Cols<=1600&&Course.Rows<=1600','Course.Cols<=6400&&Course.Rows<=6400');
 patch('CoastMode.cpp','if(FFileHelper::LoadFileToArray(Map,*(DataRoot/TEXT("cape.bin")))&&Map.Num()>16)',`const FString RegionFile=DataRoot/TEXT("peninsula.bin");
 if((FFileHelper::LoadFileToArray(Map,*RegionFile)||FFileHelper::LoadFileToArray(Map,*(DataRoot/TEXT("cape.bin"))))&&Map.Num()>16)`);
 // Keep actual cover visible on the slopes. Blend four corner samples for softer boundaries.
 patch('Peninsula.inl','SetSurface(6);Quad(A,B,D,E,Hex,Light);SetSurface(0);',`SetSurface(6);Quad(A,B,D,E,Hex,Light);SetSurface(0);
 const int Corners[]={K,K+1,K+Side+1,K+Side};
 for(int J0=0;J0<4;J0++){
  const uint32 Swatch=LandTones[Cells[Corners[J0]].Cover];
  auto Lin=[](uint32 Byte){double V0=double(Byte&255)/255.;return uint8(V0*V0*255.);};
  C[C.Num()-4+J0]=FColor(Lin(Swatch>>16),Lin(Swatch>>8),Lin(Swatch));
 }`);
 const shaders=dest+'ShadersAtlas/';
 for(const f of ['materials.py','wind.hlsl','noise.hlsl','sky.hlsl','surface.hlsl'])save(shaders+f,read('unreal/horizon/'+f));
 overlay('ShadersAtlas/surface.hlsl','pigment=lerp(slope,pigment,.065);','pigment=lerp(slope,pigment*(.38+.55*variation),.42*(1.-crag));');
 overlay('ShadersAtlas/surface.hlsl','float cloudShade=',asset('kit.hlsl')+'\nfloat cloudShade=');
};
