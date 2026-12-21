#include "CoastMode.h"
#include "ProceduralMeshComponent.h"

// A camera-centred sky with a fixed compass bearing for the sun. Cloud bands
// are sampled on a horizontal plane and remain continuous across the azimuth seam.
void ACoastMode::MakeSky(){
 const bool Gold=SunMode==1,Dusk=SunMode==2;
 const bool Wet=WeatherMode==2, Mist=WeatherMode==1;
 const FVector Horizon=Wet?FVector(96,113,125):Dusk?FVector(200,83,81):Gold?FVector(255,157,62):FVector(190,212,225);
 const FVector Zenith=Wet?FVector(26,38,58):Dusk?FVector(3,5,26):Gold?FVector(23,54,106):FVector(4,55,148);
 const FVector Glow=Gold?FVector(242,118,38):Dusk?FVector(132,42,32):FVector(90,87,70);
 const FVector Light=FVector(Gold||Dusk?-1:1,.35,Dusk?.04:Gold?.13:.42).GetSafeNormal();
 TArray<FVector> V;TArray<FColor> C;TArray<int32> T;
 auto Color=[](FVector K){return FColor(uint8(FMath::Clamp(K.X,0.,255.)),uint8(FMath::Clamp(K.Y,0.,255.)),uint8(FMath::Clamp(K.Z,0.,255.)));};
 const int Segments=300,Rows=80;
 for(int J=-4;J<=Rows;J++){
  const double El=J<=0?J*PI/8:(PI/2)*FMath::Pow(J/double(Rows),1.33);
  for(int I=0;I<=Segments;I++){
   const double Az=I*PI*2/Segments;
   const FVector N(cos(Az)*cos(El),sin(Az)*cos(El),sin(El));
   double Z=FMath::Max(N.Z,0.);
   double U=1.-exp(-Z*(Dusk?7.4:Gold?4.1:5.8));
   FVector RGB=FMath::Lerp(Horizon,Zenith,U);
   const double Dot=FMath::Max(0.,FVector::DotProduct(N,Light));
   if(!Wet)RGB+=Glow*(.43*pow(Dot,8.)+.95*pow(Dot,210.));
   if(Z>.035){
    const FVector2D P=FVector2D(N.X,N.Y)*(.87/(Z+.015));
    double H=0,Weight=.64;
    for(int O=0;O<4;O++){
     H+=Weight*FMath::PerlinNoise2D(P*(1<<O)+FVector2D(43,21));Weight*=.53;
    }
    const double Opacity=FMath::Clamp((H+(Wet?.32:-.08))*2.4,0.,.88)*FMath::Min(1.,(Z-.035)*10.);
    const FVector Cloud=Wet?FVector(78,90,109):Dusk?FVector(58,34,66):Gold?FVector(246,156,98):FVector(228,235,241);
    RGB=FMath::Lerp(RGB,Cloud*(1.-H*.55),Opacity);
   }
   if(Mist)RGB=FMath::Lerp(RGB,FVector(172,191,198),.71*exp(-Z*1.1));
   const int K=V.Add(N*3300000);
   C.Add(Color(RGB));
   if(I&&J>-4){
    const int L=K-Segments-1;
    T.Append({K,K-1,L,L,K-1,L-1,K,L,K-1,L,L-1,K-1});
   }
  }
 }
 auto Disc=[&](FVector N,double R,int Sides,FColor Hue){
  FVector X,Y;N.FindBestAxisVectors(X,Y);
  int A=V.Add(N*3050000); C.Add(Hue);
  for(int J=0;J<=Sides;J++){
   const double Angle=J*PI*2/Sides;
   V.Add((N+(X*cos(Angle)+Y*sin(Angle))*R)*3050000);C.Add(Hue);
   if(J)T.Append({A,A+J,A+J+1,A,A+J+1,A+J});
  }
 };
 if(!Wet&&!Mist){
  Disc(Light,Gold?.033:.022,48,Dusk?FColor(255,96,39):FColor(255,251,205));
  if(Dusk){
   FRandomStream Stars(245);
   for(int I=0;I<630;I++){
    FVector D=Stars.VRand();if(D.Z>.22)Disc(D,.00135,4,FColor(149,162,205));
   }
  }
 }
 Atmosphere->CreateMeshSection(0,V,T,{},{},C,{},false);
}
void ACoastMode::Precipitation(FVector Eye,FRotator Aim){
 if(WeatherMode!=2||CameraMode==3){
  if(Rain->GetNumSections())Rain->ClearAllMeshSections();
  return;
 }
 TArray<FVector> V;TArray<FColor> C;TArray<int32> T;
 const bool Create=Rain->GetNumSections()==0;
 FRandomStream Drops(953);
 const FVector Right=Aim.RotateVector(FVector::RightVector);
 for(int J=0;J<580;J++){
  const double X=1.4+11*Drops.FRand(),Y=(Drops.FRand()*2-1)*X;
  const double Z=8-fmod(20*Drops.FRand()+Clock*(9+4*Drops.FRand()),16.);
  const FVector Start=Eye+(Aim.Vector()*X+Right*Y+FVector::UpVector*Z)*100;
  const FVector End=Start+FVector(-2,1.8,-12);
  const FVector W=Right*(.042*X);
  const int K=V.Num();
  V.Append({Start-W,Start+W,End+W,End-W});
  FColor A(44,57,71),B(115,132,154); C.Append({A,A,B,B});
  if(Create)T.Append({K,K+1,K+2,K,K+2,K+3,K+2,K+1,K,K+3,K+2,K});
 }
 if(Create)Rain->CreateMeshSection(0,V,T,{},{},C,{},false);
 else Rain->UpdateMeshSection(0,V,{},{},C,{});
}
