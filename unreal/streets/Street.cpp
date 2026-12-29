#include "CoastMode.h"
#include "ProceduralMeshComponent.h"
#include "StreetMesh.h"
#include "Motor.inl"
#include "Walker.inl"

void ACoastMode::StreetScene(){
 if(!LifeMesh)return;
 FStreetBatch Draw;
 for(const FStreetVisit& Visit:Visitors){
  const double Gap=Visit.Index-Station;
  if(Gap>98.||Gap+Visit.Run<-28.)continue;
  if(Visit.Car()){
   double Remaining=0.;
   if(Visit.Role==EStreetRole::Queue&&Visit.Run>0.){
    // A seek backwards must not reverse a car that is already stopped.
    if(Gap<=35.)Arrival.FindOrAdd(Visit.Key,Clock);
    const double* Stamp=Arrival.Find(Visit.Key);
    const double Start=Stamp?*Stamp:Clock;
    const double Speed0=FMath::Min(4.8,FMath::Sqrt(2.6*Visit.Run));
    Remaining=SBStreet::Approach(Visit.Run,Clock-Start,Speed0);
   }
   Draw.Motor(Visit,Remaining,FMath::Abs(Gap)+Remaining);
  }else{
   const bool Running=Visit.Role==EStreetRole::Jog;
   const double Velocity=(Running?2.78:1.12)+((Visit.Key>>3)%40)*.01;
   const auto Pose=Visit.Role==EStreetRole::Wait?
    SBStreet::Step{.5*Visit.Run,-Visit.Side*SBStreet::Pi*.5,0.,0.}:
    SBStreet::Patrol(Visit.Run,Velocity,Clock+.01*(Visit.Key%3200));
   const double Where=Visit.Index+Pose.Along;
   const double Lo=2.*floor(Where*.5),Side0=Visit.Side*Visit.Offset;
   const FVector A=Point(Lo,Side0,Visit.Level),B=Point(Lo+2,Side0,Visit.Level);
   const FVector Centre=FMath::Lerp(A,B,(Where-Lo)*.5);
   const FVector Direction=(Point(Where+1.,0.,0.)-Point(Where-1.,0.,0.)).GetSafeNormal2D();
   Draw.Frame(Centre,Direction.RotateAngleAxis(Pose.Turn*(180./SBStreet::Pi),FVector::UpVector),FMath::Abs(Where-Station)<26.);
   Draw.Walker(Visit,Pose,Clock);
  }
 }
 const int32 Count=Draw.V.Num();
 if(Count==0){
  if(StreetCount>0)LifeMesh->ClearMeshSection(0);
 }else if(Count!=StreetCount){
  TArray<int32> Tri;
  Tri.Reserve(3*Count);
  for(int I=0;I<Count;I+=4)Tri.Append({I,I+1,I+2,I,I+2,I+3,I+2,I+1,I,I+3,I+2,I});
  LifeMesh->CreateMeshSection(0,Draw.V,Tri,{},Draw.UV,Draw.C,{},false);
 }else LifeMesh->UpdateMeshSection(0,Draw.V,{},Draw.UV,Draw.C,{});
 StreetCount=Count;
}
