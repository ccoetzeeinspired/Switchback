module.exports=ctx=>{
 const {dest,read,save,overlay}=ctx;
 require('../atlas/integrate.cjs')(ctx);
 const src='Source/Pass/';
 const patch=(f,a,b)=>overlay(src+f,a,b);
 for(const f of ['Region.h','Blocks.inl','Palm.inl','Riders.inl'])save(dest+src+f,read('unreal/earth/'+f));
 patch('Road.h','#include "CoreMinimal.h"','#include "CoreMinimal.h"\n#include "Region.h"');
 patch('Road.h','struct FPassRoad {','struct FPassRoad {\n TSharedPtr<FEarthRegion,ESPMode::ThreadSafe> Earth=MakeShared<FEarthRegion,ESPMode::ThreadSafe>();');
 patch('CoastMode.cpp',' View=GetWorld()', ' Course.Earth->Load(DataRoot,Course.Grid->Num());\n View=GetWorld()');
 patch('Peninsula.inl','// Cache the road basis','#include "Blocks.inl"\n// Cache the road basis');
 patch('Peninsula.inl','const uint32 Swatch=LandTones[Cells[Corners[J0]].Cover];',`const FVector SiteP=Cells[Corners[J0]].Vertex*.01;
  const int Col=FMath::Clamp(int(SiteP.X*Cols/Width),0,Cols-1),Row=FMath::Clamp(int(SiteP.Y*Rows/Depth),0,Rows-1);
  const int Pixel=3*(Row*Cols+Col);
  const auto& RGB=Earth->RGB;
  const uint32 Swatch=RGB.Num()?(uint32(RGB[Pixel])<<16|uint32(RGB[Pixel+1])<<8|RGB[Pixel+2]):LandTones[Cells[Corners[J0]].Cover];`);
 patch('Geo.inl','if(I%20==0){','if(!HasCity&&I%20==0){');
 patch('Peninsula.inl','  #include "Geo.inl"',`  const bool GeoAtlantic=From.CenterCm.Y*.01/Depth<.29&&From.CenterCm.X*.01/Width<.48;
  #include "Geo.inl"
  #include "Palm.inl"`);
 patch('Peninsula.inl','const bool Tree=Urban?I%20==14:Cover==1&&I%8==0;', 'const bool Tree=Urban&&!GeoAtlantic&&I%20==14;');
 overlay('ShadersAtlas/surface.hlsl','float cloudShade=',read('unreal/earth/facade.hlsl')+'\nfloat cloudShade=');
 overlay('ShadersAtlas/surface.hlsl','.42*(1.-crag)', '.78-.27*crag');
 overlay('Config/DefaultEngine.ini','r.TemporalAACurrentFrameWeight=0.12','r.TemporalAACurrentFrameWeight=0.26');
};
