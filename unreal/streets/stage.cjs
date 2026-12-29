'use strict'
const path=require('node:path'),fs=require('node:fs')
const {out,root,project:base,read,save,edit,overlay}=require('../atmosphere/stage.cjs')
const project=path.join(out,'Streets')
function stage(warm=false){
 overlay(base,project,warm?null:apply)
 const clouds=path.join(project,'Clouds.tga')
 if(!fs.existsSync(clouds))save(clouds,require('../atmosphere/volume.cjs').generate().tga)
}
function apply(files){
 const src='Source/Pass/',get=f=>read(path.join(__dirname,f))
 const update=(file,...pairs)=>files.set(file,pairs.reduce((s,[a,b])=>edit(s,a,b),files.get(file)))
 const change=(file,...pairs)=>update(src+file,...pairs)
 for(const file of ['StreetMath.h','Arms.inl','Crossings.inl'])files.set(src+file,get(file))
 change('Meridian.h',['#include "CoreMinimal.h"','#include "CoreMinimal.h"\n#include "StreetMath.h"'],
  [' bool Crossing=false',' uint8 Reach[2]={}; int8 Skew[2]={}; bool Mouth[2]={},Entry[2]={};\n bool Crossing=false'],
  ['     const FVector2D Edge=', '     #include "Arms.inl"\n     const FVector2D Edge='],
  ['  int Cross=0,Signals=0,Stops=0;','  #include "Crossings.inl"\n  int Cross=0,Signals=0,Stops=0;'])
 for(const file of ['StreetPlan.h'])files.set(src+file,get(file))
 change('Road.h',['#include "Meridian.h"','#include "Meridian.h"\n#include "StreetPlan.h"'],[' FFieldPatch StationPlants;', ' FFieldPatch StationPlants;\n FStreetPlan StreetLife;'])
 change('Shoulder.inl',['if(RsSite.Paved){','if(RsSite.Paved){\n if(RsNear&&I>=0&&I+2<=Length)StreetLife.Mark(I,S,false,RsCrowd||Mapped.Bus==S||Mapped.Signal||Mapped.Stop||Mapped.Mouth[S>0]);'])
 change('Promenade.inl',['if(Close){','if(Close){\n if(I>=0&&I+2<=Length)StreetLife.Mark(I,S,true,false);'])
 change('Spectators.inl',['const bool CrowdStation=Close','const bool CrowdStation=!Mapped.Mouth[S>0]&&Close'])
 change('Road.cpp',['  #include "Peninsula.inl"\n  return;\n }\n #include "Uplands.inl"', '  #include "Peninsula.inl"\n }else{\n  #include "Uplands.inl"\n }\n #include "District.inl"'])
 for(const file of ['District.inl','Hold.inl','Cafe.inl','Footways.inl'])files.set(src+file,get(file))
 change('Scatter.inl',['UE_LOG(LogTemp,Display,TEXT("Landscapes tile',`{
 const FStreetPlan& City0=Pending->StreetLife;
 UE_LOG(LogTemp,Display,TEXT("Streets tile %d walkers %d parked %d arms %d queues %d cafes %d rejected %d"),Chunk,City0.Walkers,City0.Parked,City0.Junctions,City0.Queues,City0.Cafes,City0.Rejected);
 Visitors=MoveTemp(Pending->StreetLife.Visits);
}
UE_LOG(LogTemp,Display,TEXT("Landscapes tile`])
 change('CoastMode.h',[' void MakeSky();',` UProceduralMeshComponent* LifeMesh=nullptr;
 TArray<FStreetVisit> Visitors;
 TMap<uint32,double> Arrival;
 int32 StreetCount=-1;
 void StreetScene();
 void MakeSky();`])
 change('CoastMode.cpp',[' KeyLight=NewObject<',' LifeMesh=NewMesh();LifeMesh->SetMaterial(0,GroundPaint);\n KeyLight=NewObject<'],['Revision=P.Rev;Chunk=-1;','Revision=P.Rev;Chunk=-1;Visitors.Reset();Arrival.Reset();'])
 for(const file of ['Street.cpp','StreetMesh.h','Walker.inl','Motor.inl'])files.set(src+file,get(file))
 change('CoastMode.cpp',[' #include "Riders.inl"',' StreetScene();\n #include "Riders.inl"'])
 files.set(src+'Frontage.inl',get('Frontage.inl'))
 change('Street.inl',['if(LsStyle==2||LsStyle==3){','#include "Frontage.inl"\nif(LsStyle==2||LsStyle==3){'])
 for(const file of ['Balconies.inl','TownBalconies.inl'])change(file,['if((K+ID)%3==1){','if((K+ID)%3==1&&(K!=ID%Bays||ID%5==0)){'])
 for(const file of ['Furniture.inl','InlandFurniture.inl'])change(file,['  const double PropSide=double(S0);','  if(!QuietStreets&&Mapped.Mouth[S0>0])continue;\n  const double PropSide=double(S0);'])
 change('Road.h',[' FStreetPlan StreetLife;', ' FStreetPlan StreetLife;\n bool QuietStreets=false;'])
 change('Road.cpp',[' #include "District.inl"', ' if(!QuietStreets){\n  #include "District.inl"\n }'])
 change('CoastMode.cpp',[' Tile->Version=Revision;', ' Tile->QuietStreets=FParse::Param(FCommandLine::Get(),TEXT("QuietStreets"));\n Tile->Version=Revision;'])
 change('Spectators.inl',['!Mapped.Mouth[S>0]&&Close','(QuietStreets||!Mapped.Mouth[S>0])&&Close'])
 update('ShadersAtlas/surface.hlsl',['if(layer==13)extra+=',get('street.hlsl')+'\nif(layer==13)extra+='])
 change('Peninsula.inl',
  ['   return Position(XY,Z);\n  };\n  const double GroundNext=',`   // Ease back the embankment under a mapped access street. Both tiles
   // evaluate the same station when they meet at the end of a slab.
   if(!QuietStreets&&L>=2){
    for(int SideD=-16;SideD<=16;SideD+=2){
     const auto& Branch=AtlasLayer->At(X+SideD);
     const int SideI=S>0?1:0;
     if(!Branch.Reach[SideI]||Branch.Reach[SideI]+4<5+4*L)continue;
     const double Off=FMath::Abs(double(SideD)+Branch.Skew[SideI]*.01*(4*L-2));
     const double Blend=SBStreet::Ease((10.-Off)/4.);
     Z=FMath::Lerp(Z,FMath::Min(Z,Height(X+SideD)-.42),Blend);
    }
   }
   return Position(XY,Z);
  };
  const double GroundNext=`],
  ['  if(!GeoAtlantic&&I%20==14&&!Mapped.Bridge()){','  if(!GeoAtlantic&&I%20==14&&!Mapped.Bridge()&&(QuietStreets||!Mapped.Mouth[S>0])){'])
 change('Palm.inl',['if(Urban&&Close&&GeoAtlantic','if((QuietStreets||!Mapped.Mouth[S>0])&&Urban&&Close&&GeoAtlantic'])
 change('Cape.inl',['RsTree=GeoAtlantic','RsTree=(QuietStreets||!Mapped.Mouth[S>0])&&GeoAtlantic'])
}
if(require.main===module)stage(process.argv.includes('--warm'))
module.exports={root,out,project,read,save,edit,stage}
