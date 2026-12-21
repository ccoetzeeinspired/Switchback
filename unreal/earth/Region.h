#pragma once
#include "CoreMinimal.h"
struct FEarthBlock {
 TArray<FVector2D> Line;
 FVector2D Centre=FVector2D::ZeroVector;
 double Size=0;
 bool Road=false;
};
struct FEarthRegion {
 TArray<FEarthBlock> Features;
 TMap<FIntPoint,TArray<int32>> Bins;
 TArray<uint8> RGB;
 TArray<FVector> Palm;
 TArray<FColor> Hues;
 TArray<int> Tri;
 static FIntPoint Cell(FVector2D P){return FIntPoint(FMath::FloorToInt(P.X/256.),FMath::FloorToInt(P.Y/256.));}
 void Load(const FString& Path,int Count){
  if(!FFileHelper::LoadFileToArray(RGB,*(Path/TEXT("earth.rgb")))||RGB.Num()!=Count*3)RGB.Reset();
  TArray<uint8> Raw;
  int At=0;
  auto Read=[&](){uint32 U;FMemory::Memcpy(&U,Raw.GetData()+At,4);At+=4;return U;};
  auto Real=[&](){float X;FMemory::Memcpy(&X,Raw.GetData()+At,4);At+=4;return double(X);};
  if(FFileHelper::LoadFileToArray(Raw,*(Path/TEXT("palm.bin")))&&Raw.Num()>8){
   const uint32 N=Read(),M=Read();
   if(N<=50000&&M<=240000&&M%3==0&&int(8+16*N+4*M)==Raw.Num()){
    for(uint32 I=0;I<N;I++){
     const double X=Real(),Y=Real(),Z=Real();
     Palm.Add(FVector(X,Y,Z));Hues.Add(FColor(Raw[At],Raw[At+1],Raw[At+2]));At+=4;
    }
    for(uint32 I=0;I<M;I++){uint32 K=Read();if(K>=N){Tri.Reset();break;}Tri.Add(int(K));}
   }
  }
  At=0;
  if(!FFileHelper::LoadFileToArray(Raw,*(Path/TEXT("streets.bin"))))return;
  while(At+12<=Raw.Num()){
   const uint32 Kind=Read(),N=Read();const double Size=Real();
   if(N<2||N>1024||At+int(N)*8>Raw.Num()||!(Size>0&&Size<=180))break;
   FEarthBlock B;B.Size=Size;B.Road=Kind==2;
   B.Line.Reserve(N);
   for(uint32 J=0;J<N;J++){
    const double X=Real(),Y=Real();
    B.Line.Emplace(X,Y);B.Centre+=B.Line.Last();
   }
   B.Centre/=double(N);
   if(!B.Centre.ContainsNaN()){
    const int ID=Features.Add(MoveTemp(B));
    const auto& Item=Features[ID];
    Bins.FindOrAdd(Cell(Item.Centre)).Add(ID);
    if(Item.Road)for(auto P:Item.Line)Bins.FindOrAdd(Cell(P)).AddUnique(ID);
   }
  }
  UE_LOG(LogTemp,Display,TEXT("Atlas 5.2 loaded %d features, %d palm faces, %d colour samples"),Features.Num(),Tri.Num()/3,RGB.Num()/3);
 }
};
