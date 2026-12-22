#pragma once
#include "Region.h"

// Metres, plan view. Built once per track, shared read-only by streaming tiles.
struct FApexCorridor {
 TMap<FIntPoint,TArray<FVector2D>> Cells;
 TSet<int32> Blocked;
 bool Invalid=false;
 static FIntPoint Cell(FVector2D P){
  return FIntPoint(FMath::FloorToInt(P.X/32.),FMath::FloorToInt(P.Y/32.));
 }
 static double Gap2(FVector2D P,FVector2D A,FVector2D B){
  const auto E=B-A;
  const double T=FMath::Clamp(((P-A)|E)/FMath::Max(1.e-12,E.SizeSquared()),0.,1.);
  return (P-A-E*T).SizeSquared();
 }
 // Test the same triangle fan as the roof, including concave footprints.
 static bool Near(FVector2D P,TArrayView<const FVector2D> Ring,FVector2D C,double Radius){
  if((P-C).SizeSquared()<=Radius*Radius)return true;
  FVector2D A=Ring.Last();
  for(auto B:Ring){
   if(Gap2(P,A,B)<=Radius*Radius||Gap2(P,C,B)<=Radius*Radius)return true;
   const double U=(B-A)^(P-A),V=(C-B)^(P-B),W=(A-C)^(P-C);
   if((U>0&&V>0&&W>0)||(U<0&&V<0&&W<0))return true;
   A=B;
  }
  return false;
 }
 bool Hits(TArrayView<const FVector2D> Ring,FVector2D C,double Buffer) const {
  if(Invalid||Ring.Num()<2)return true;
  const double Radius=Buffer+1.; // Every chord point is within 1 m of a sample.
  FBox2D Box(ForceInit);
  for(auto P:Ring)Box+=P;
  Box=Box.ExpandBy(Radius);
  const auto Lo=Cell(Box.Min),Hi=Cell(Box.Max);
  if(double(Hi.X)-Lo.X>512||double(Hi.Y)-Lo.Y>512)return true;
  for(int X=Lo.X;X<=Hi.X;X++)for(int Y=Lo.Y;Y<=Hi.Y;Y++){
   const auto* Bin=Cells.Find(FIntPoint(X,Y));
   if(Bin)for(auto P:*Bin)if(Box.IsInsideOrOn(P)&&Near(P,Ring,C,Radius))return true;
  }
  return false;
 }
 bool HouseHits(FVector Centre,FVector HalfX,FVector HalfY) const {
  const FVector2D C=FVector2D(Centre)*.01,X=FVector2D(HalfX)*.01,Y=FVector2D(HalfY)*.01;
  const FVector2D R[]={C-X-Y,C+X-Y,C+X+Y,C-X+Y};
  return Hits(MakeArrayView(R),C,5.5);
 }
 template<class F> void Build(double Length,F&& At,const FEarthRegion* Region){
  FVector2D A=At(-44);
  int Total=0;
  for(int D=-44;D<=Length+46;D+=2){
   const FVector2D B=At(D);
   const double Span=(B-A).Size();
   if(!(Span<=4096.)||B.GetAbsMax()>1.e8||Total>3000000){Invalid=true;break;}
   const int N=FMath::Max(1,FMath::CeilToInt(Span*.5));
   for(int K=1;K<=N;K++){
    const auto P=A+(B-A)*(double(K)/N);
    Cells.FindOrAdd(Cell(P)).Add(P);
   }
   Total+=N;
   A=B;
  }
  if(!Region)return;
  const bool Audit=FParse::Param(FCommandLine::Get(),TEXT("AuditClearance"));
  for(int ID=0;ID<Region->Features.Num();ID++){
   const auto& Block=Region->Features[ID];
   if(!Block.Road&&Hits(MakeArrayView(Block.Line),Block.Centre,7.)){
    Blocked.Add(ID);
    if(Audit)UE_LOG(LogTemp,Display,TEXT("Apex clearance omit %d"),ID);
   }
  }
  UE_LOG(LogTemp,Display,TEXT("Apex clearance %d samples, %d exclusions, invalid %d"),Total,Blocked.Num(),int(Invalid));
 }
};
