#pragma once
#include "CoreMinimal.h"
#include "StreetMath.h"

enum class EStreetRole : uint8 { Walk, Jog, Wait, Park, Queue };
struct FStreetVisit {
 EStreetRole Role=EStreetRole::Walk;
 int Index=0,Side=1;
 uint32 Key=0;
 double Offset=0.,Run=0.,Level=0.;
 FVector Anchor=FVector::ZeroVector;
 FVector Forward=FVector::ForwardVector;
 bool Car()const{return Role==EStreetRole::Park||Role==EStreetRole::Queue;}
};
struct FStreetPlan {
 TMap<int,uint8> Bands[2];
 TArray<FStreetVisit> Visits;
 int Parked=0,Junctions=0,Queues=0,Walkers=0,Cafes=0,Rejected=0;
 void Mark(int D,int Side,bool Water,bool Busy){
  Bands[Side>0?1:0].Add(D,Busy?3:Water?2:1);
 }
};
