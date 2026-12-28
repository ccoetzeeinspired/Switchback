#pragma once
#include "Corridor.h"
#include "Habitat.h"

// Keep instances entirely in the CPU tile until its revision wins the swap.
// All models have a 1 m maximum footprint diameter around their origin.
struct FFieldPatch {
 static constexpr int Count=12;
 TArray<FTransform> Items[Count];
 int Rejected=0;
 static bool Room(const FApexCorridor* Map,FVector Centre,double WidthM){
  if(!Map)return true;
  if(Map->Invalid)return false;
  const FVector2D P=FVector2D(Centre)*.01;
  // Centres are sampled at <=2 m including every corner. If the nearest point
  // is inside a chord, its along-track separation from a sample is <=1 m.
  const double Radius2=FMath::Square(3.96+WidthM*.5)+1.;
  const double Range=FMath::Sqrt(Radius2);
  const auto Lo=Map->Cell(P-FVector2D(Range,Range)),Hi=Map->Cell(P+FVector2D(Range,Range));
  for(int X=Lo.X;X<=Hi.X;X++)for(int Y=Lo.Y;Y<=Hi.Y;Y++){
   if(const auto* Bin=Map->Cells.Find(FIntPoint(X,Y)))
    for(const auto& Q:*Bin)if((P-Q).SizeSquared()<Radius2)return false;
  }
  return true;
 }
 void Plant(const FApexCorridor* Map,int Id,FVector Centre,double WidthM,double Tall,double Yaw){
  if(!Room(Map,Centre,WidthM)){++Rejected;return;}
  Items[Id].Emplace(FRotator(0,Yaw,0),Centre,FVector(WidthM,WidthM,WidthM*Tall));
 }
};
