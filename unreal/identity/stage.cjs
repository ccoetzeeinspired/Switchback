'use strict'
const path=require('node:path'),fs=require('node:fs')
const {out,root,project:base,read,save,edit}=require('../streets/stage.cjs')
const {overlay}=require('../atmosphere/stage.cjs')
const project=path.join(out,'Identity')
function stage(){
 overlay(base,project,apply)
 const clouds=path.join(project,'Clouds.tga')
 if(!fs.existsSync(clouds))save(clouds,require('../atmosphere/volume.cjs').generate().tga)
}
function apply(files){
 const src='Source/Pass/',get=f=>read(path.join(__dirname,f))
 const update=(file,...pairs)=>files.set(file,pairs.reduce((s,[a,b])=>edit(s,a,b),files.get(file)))
 const change=(file,...pairs)=>update(src+file,...pairs)
 change('Region.h',['#include "CoreMinimal.h"','#include "CoreMinimal.h"\n#include "Misc/Crc.h"'],[' bool Road=false;', ' bool Road=false;\n uint8 UseType=0,RoofType=0,RoofCover=0,WallType=0;'],
 ['  UE_LOG(LogTemp,Display,TEXT("Atlas 5.2 loaded', '  #include "Attributes.inl"\n  UE_LOG(LogTemp,Display,TEXT("Atlas 5.2 loaded'])
 change('Road.h',[' FFieldPatch StationPlants;', ' FFieldPatch StationPlants;\n int Houses=0,PitchedRoofs=0,IdentitySites=0,PlantedFronts=0;'])
 change('Scatter.inl',['UE_LOG(LogTemp,Display,TEXT("Landscapes tile', 'UE_LOG(LogTemp,Display,TEXT("Identity tile %d homes %d pitched %d landmarks %d gardens %d"),Chunk,Pending->Houses,Pending->PitchedRoofs,Pending->IdentitySites,Pending->PlantedFronts);\nUE_LOG(LogTemp,Display,TEXT("Landscapes tile'])
 for(const f of ['Attributes.inl','DistrictStyle.h','Architecture.inl','Heritage.inl','Beacon.inl'])files.set(src+f,get(f))
 change('Road.h',['#include "Region.h"','#include "Region.h"\n#include "DistrictStyle.h"'])
 for(const file of ['Blocks.inl','Town.inl']){
  const code=files.get(src+file),start=code.indexOf('  const double Top=Level+B.Size;'),end=code.indexOf('\n }\n SetSurface(0);',start)
  if(start<0||end<=start)throw Error('Base footprint code changed')
  change(file,[code.slice(start,end),'  #include "Architecture.inl"'])
 }
 change('Blocks.inl',[' for(int ID:Nearby){',' #include "Heritage.inl"\n for(int ID:Nearby){'],
  ['  if((B.Centre-Base).SizeSquared()>620.*620.)continue;', '  if((B.Centre-Base).SizeSquared()>620.*620.)continue;\n  if(Represented.Contains(ID))continue;'])
 const oldSite=files.get(src+'Geo.inl')
 const start=oldSite.indexOf('  const FVector Tower=Site('),end=oldSite.indexOf('\n }\n if(Chappies',start)
 if(start<0||end<=start)throw Error('Original beacon moved')
 change('Geo.inl',[oldSite.slice(start,end),'  #include "Beacon.inl"'])
 update('ShadersAtlas/surface.hlsl',['if(layer==46){',get('Masonry.hlsl')+'\nif(layer==46){'])
 files.set(src+'Plots.inl',get('Plots.inl'))
 change('Peninsula.inl',['#include "Blocks.inl"','#include "Plots.inl"\n#include "Blocks.inl"'],
  ['  const bool Urban=Esplanade', '  const double Frontage=LotBlend(ToGrid(From.At(12.*Y,0)));\n  const bool ClearView=VisibleSite(ToGrid(From.At(14.*Y,0)));\n  const bool Urban=Esplanade'],
  ['   return Position(XY,Z);','   if(L>=2)Z=FMath::Lerp(Z,FMath::Min(Z,BaseZ-.16),LotBlend(XY));\n   return Position(XY,Z);'],
  ['  #include "Palm.inl"','  if(!ClearView){\n   #include "Palm.inl"\n  }'],
  ['  if(!GeoAtlantic&&I%20==14','  if(!ClearView&&!GeoAtlantic&&I%20==14'])
 change('Blocks.inl',['  #include "Architecture.inl"','  FBox2D Lot(ForceInit);\n  for(const auto& Vertex:B.Line)Lot+=Vertex;\n  AddLot(Lot);\n  #include "Architecture.inl"'])
 change('Granite.inl',[' }else if(Upland&&!CapeCut){',' }else if(Upland&&!CapeCut&&Frontage<1.){'],
  ['   const double Rise=FMath::Clamp(3.5+Cut*.62,2.6,19.)*(.48+Fold);','   const double FreeRock=1.-LotBlend(ToGrid(Section.At(12.*S,0)));\n   const double Rise=FMath::Clamp(3.5+Cut*.62,2.6,19.)*(.48+Fold)*FreeRock;'],
  ['if(!CapeCut&&!Rail&&Cover!=4&&I%8==0','if(!ClearView&&!CapeCut&&!Rail&&Cover!=4&&I%8==0'])
}
if(require.main===module)stage()
module.exports={root,out,project,read,save,edit,stage}
