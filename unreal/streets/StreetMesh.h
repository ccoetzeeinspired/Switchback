#pragma once
#include "StreetPlan.h"

// A single two-sided batch for the street. Vertices are local metres until
// submission. Every face has four vertices, so topology depends on count only.
struct FStreetBatch {
 TArray<FVector> V;
 TArray<FColor> C;
 TArray<FVector2D> UV;
 FVector Origin,X,Y,Z;
 bool Fine=false;
 void Frame(FVector Root,FVector Ahead,bool Close){
  Origin=Root;
  X=Ahead.GetSafeNormal();
  Y=FVector(-X.Y,X.X,0.).GetSafeNormal();
  Z=X^Y;
  Fine=Close;
 }
 FVector P(double A,double B,double H)const{return Origin+(X*A+Y*B+Z*H)*100.;}
 static FColor Tint(uint32 Paint){
  auto Linear=[](int N){const int T=N&255;return uint8((T*T+127)/255);};
  return FColor(Linear(Paint>>16),Linear(Paint>>8),Linear(Paint));
 }
 void Quad(FVector A,FVector B,FVector D,FVector E,uint32 Dye,int Layer=0){
  const auto Ink=Tint(Dye);
  V.Append({A,B,D,E});
  for(int J=0;J<4;J++){C.Add(Ink);UV.Emplace(Layer,0.);}
 }
 void Box(FVector At,double W,double B,double H,uint32 Dye,int Layer=0){
  const FVector A=X*(50.*W),R=Y*(50.*B),U=Z*(50.*H);
  for(double S:{-1.,1.}){
   auto Face=[&](FVector N,FVector I,FVector J){const FVector O=At+N*S;Quad(O-I-J,O+I-J,O+I+J,O-I+J,Dye,Layer);};
   Face(A,R,U);Face(R,A,U);Face(U,A,R);
  }
 }
 void Tube(FVector A,FVector B,double RA,double RB,uint32 Dye,int Layer=0,int Count=0){
  const FVector Axis=(B-A).GetSafeNormal();
  const FVector U=(Axis^(FMath::Abs(Axis.Z)>.85?X:Z)).GetSafeNormal();
  const FVector W=Axis^U;
  const int N=Count?Count:Fine?8:5;
  FVector Prior=U*100.;
  for(int J=1;J<=N;J++){
   const double T=J*(2.*SBStreet::Pi/N);
   const FVector Next=(U*cos(T)+W*sin(T))*100.;
   Quad(A+Prior*RA,A+Next*RA,B+Next*RB,B+Prior*RB,Dye,Layer);
   Prior=Next;
  }
 }
 void Oval(FVector At,double A,double B,double H,uint32 Dye,int Layer=0){
  const int N=Fine?9:6,M=Fine?6:4;
  auto Dot=[&](double I,double J){
   const double T=I*(2.*SBStreet::Pi/N),K=(J/M-.5)*SBStreet::Pi;
   return At+(X*(A*cos(T)*cos(K))+Y*(B*sin(T)*cos(K))+Z*(H*sin(K)))*100.;
  };
  for(int J=0;J<M;J++)for(int I=0;I<N;I++)
   Quad(Dot(I,J),Dot(I+1,J),Dot(I+1,J+1),Dot(I,J+1),Dye,Layer);
 }
 void Motor(const FStreetVisit& Visit,double Remaining,double Gap);
 void Walker(const FStreetVisit& Visit,const SBStreet::Step& Pose,double Time);
};
