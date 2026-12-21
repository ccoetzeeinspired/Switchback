#include "Road.h"
double FPassRoad::Height(double D) const {
 if(Heights.Num()<2) return 0;
 double K=FMath::Clamp(D/Length,0.,1.)*(Heights.Num()-1);
 int I=FMath::Min(int(K),Heights.Num()-2);
 return FMath::Lerp(double(Heights[I]),double(Heights[I+1]),K-I);
}
FVector2D FPassRoad::Center(double D) const {
 double K=D/Length*(Path.Num()-1);
 int I=FMath::Clamp(int(K),0,Path.Num()-2);
 // Cubic interpolation keeps the camera tangent continuous through GPX samples.
 auto A=Path[FMath::Max(0,I-1)],B=Path[I],C=Path[I+1],E=Path[FMath::Min(Path.Num()-1,I+2)];
 if(K<0||K>Path.Num()-1)return B+(C-B)*(K-I);
 if(Path.Num()==2)return B+(C-B)*K;
 return FMath::CubicInterp(B,(C-A)*.5,C,(E-B)*.5,K-I);
}
double FPassRoad::Ground(FVector2D P,int* Cover) const {
 double X=P.X*Cols/Width-.5,Y=P.Y*Rows/Depth-.5;
 if(X<0||Y<0||X>=Cols-1||Y>=Rows-1){if(Cover)*Cover=4;return -2;}
 int I=int(Y)*Cols+int(X);
 if(Cover)*Cover=Grid[I]>>13;
 auto Z=[&](int J){return (Grid[J]>>13)==4?-2.:double(Grid[J]&8191)-512;};
 return FMath::Lerp(FMath::Lerp(Z(I),Z(I+1),X-int(X)),FMath::Lerp(Z(I+Cols),Z(I+Cols+1),X-int(X)),Y-int(Y));
}
FVector FPassRoad::Point(double D,double Y,double Z) const {
 // Lateral offset normal to the winding centreline. Inputs in metres.
 if(Path.Num()){
  FVector2D T=(Center(D+3)-Center(D-3)).GetSafeNormal();
  auto XY=Center(D)+FVector2D(-T.Y,T.X)*Y;
  return FVector(XY.X,XY.Y,Height(D)+Z)*100;
 }
 double Bend=16*sin(D/62)+38*cos(D/137);
 double Slope=16./62*cos(D/62)-38./137*sin(D/137);
 double L=Y/sqrt(1+Slope*Slope);
 return FVector(D-L*Slope,Bend+L,Height(D)+Z)*100;
}

void FPassTerrain::Generate(){
 const FVector Origin=Point(Start,0,0);
 V.Reserve(440000);C.Reserve(440000);T.Reserve(1320000);
 const bool Golden=SunMode==1,Night=SunMode==2;
 const FVector Balance=(Golden?FVector(1.2,.86,.66):Night?FVector(.68,.74,.95):FVector(1.04,1.02,1.))*
   (WeatherMode==2?.91:1.);
 const FColor FogColor=WeatherMode==2?FColor(64,87,107):Night?FColor(74,47,83):
   Golden?FColor(245,146,86):FColor(164,191,204);
 auto Quad=[&](FVector A,FVector B,FVector D,FVector E,uint32 Hex,double Shade=1.,double Top=1.){
  int I=V.Num();
  V.Append({A,B,D,E});
  const bool Lit=Night&&((Hex>>16)>226)&&((Hex&255)<184);
  const double FogDistance=WeatherMode==1?16800.:WeatherMode==2?60000.:510000.;
  const double Range=FVector::Dist(A,B)>500000?(WeatherMode==1?41000.:WeatherMode==2?38500.:0.):FVector::Dist(A,Origin);
  const double H=FMath::Max(0.,Range-15500.)/FogDistance;
  const double Fog=FMath::Min(.94,H*H/(1+H*H));
  auto Tint=[&](double F){
   auto Channel=[&](int X,double TintScale,int Scatter){
    double S=FMath::Clamp(F*X*(Lit?1.28:TintScale)/255.,0.,1.);
    return uint8(FMath::Lerp(255*S*S*sqrt(S),double(Scatter),Fog)+.5);
   };
   return FColor(Channel(Hex>>16,Balance.X,FogColor.R),Channel((Hex>>8)&255,Balance.Y,FogColor.G),Channel(Hex&255,Balance.Z,FogColor.B));
  };
  const FColor Lower=Tint(Shade),Upper=Top==1.?Lower:Tint(Top*Shade);
  C.Append({Lower,Lower,Upper,Upper});
  T.Append({I,I+1,I+2,I,I+2,I+3,I+2,I+1,I,I+3,I+2,I});
 };
 if(Cape){
  #include "Peninsula.inl"
  return;
 }
 auto Sky=[&](double X,double Y,double Z){return Origin+FVector(X,Y,Z)*100;};
 // Gradient horizon and distant ranges.
 for(int J=0;J<48;J++){
  auto Arc=[&](int K,double Radius,double Z){double A=K*PI/24;return Sky(Radius*cos(A),Radius*sin(A),Z);};
  for(int Layer=0;Layer<3;Layer++){
   auto Peak=[&](int K){return Arc(K,1900-350*Layer,85+105*sin(K*1.6+Layer)+65*cos(K*3.3)-52*Layer);};
   Quad(Arc(J,1900-350*Layer,-500),Arc(J+1,1900-350*Layer,-500),Peak(J+1),Peak(J),Layer==0?0xb4b3bd:Layer==1?0x8699aa:0x577990);
   }
 }
 Quad(Sky(-400,-800,-48),Sky(-400,2200,-48),Sky(2100,2200,-48),Sky(2100,-800,-48),0x168698,1,1.65);
 FRandomStream Sea(207);
 for(int I=0;I<900;I++){
  double X=Sea.FRandRange(35,1250),Y=Sea.FRandRange(60,950),W=Sea.FRandRange(1,16);
  Quad(Sky(X,Y,-47.8),Sky(X,Y+W,-47.8),Sky(X+1,Y+W,-47.8),Sky(X+1,Y,-47.8),0xc6eee5,Sea.FRandRange(.55f,.94f));
 }

 for(int I=Start-48;I<Start+920;I+=2){
  FRandomStream R(I+95241);
  auto Strip=[&](double A,double B,double Z,double W,uint32 Color,double L=2.,double F=1.){
   Quad(Point(I,A,Z),Point(I+L,A,Z),Point(I+L,B,W),Point(I,B,W),Color,F);
  };
  Strip(-6,5,-.04,-.04,0xb8a17e);
  Strip(-3.8,3.8,0,0,0x505969,2,R.FRandRange(.98f,1.02f));
  for(double Y:{-3.57,3.46})Strip(Y,Y+.11,.014,.014,0xffd573);
  if(I%6==0)Strip(-.065,.065,.02,.02,0xfff8df);
  Strip(4.7,20,-.04,-65,0x94745c);
  Strip(4.2,4.2,.45,.72,0x979ea2);
  Strip(4.2,4.38,.72,.72,0xe6e1cf);
  if(I%4==0){
   Strip(4.24,4.24,-.04,.86,0x53565b,.15);
   Quad(Point(I,4.15,.65),Point(I,4.35,.65),Point(I,4.35,.81),Point(I,4.15,.81),0xff7c2d);
  }
  auto Rock=[&](int X,int K){
   double Y=-4.9-K*(2.8+sin(X*.042))-.65*sin(X*.7+K);
   double Z=K*(4.8+2.2*cos(X*.031)+.9*sin(X*.34+K));
   return Point(X,Y,Z-.05);
  };
  for(int K=0;K<6;K++){
   Quad(Rock(I,K),Rock(I+2,K),Rock(I+2,K+1),Rock(I,K+1),K==5?0x788049:0xbf906d,R.FRandRange(.52f,1.05f),1.12);
  }
  // Windswept trees and canopy shadows on the cliff shoulder.
  if(I%38==0 || I%46==0){
   double Y=-4.55,S=R.FRandRange(.65f,1.25f);
   Strip(Y,-1,.023,.023,0x333b4a,1.6);
   for(int K=0;K<8;K++){
    auto Ring=[&](int X,double Radius,double Z){
     return Point(I+Radius*cos(X*PI/4)*S,Y+Radius*sin(X*PI/4)*S+.16*Z,Z*S);
    };
    Quad(Ring(K,.12,0),Ring(K+1,.12,0),Ring(K+1,.075,3.6),Ring(K,.075,3.6),0x543f31);
    for(int J=0;J<3;J++){
     double Z=2.7+J*.65,B=1.7-.36*J;
     Quad(Ring(K,B,Z),Ring(K+1,B,Z),Ring(K+1,.2,Z+1.35),Ring(K,.2,Z+1.35),J==2?0x657d43:0x305837,.7+.05*K,1.22);
     Quad(Ring(K,B,Z),Ring(K+1,B,Z),Ring(K+1,0,Z-.28),Ring(K,0,Z-.28),0x253e33);
    }
   }
  }
  for(int J=0;J<4;J++){
   double Y=J==0?4.55:-4.25-R.FRandRange(0,.65f);
   double Size=R.FRandRange(.11f,.66f);
   FVector Crown=Point(I,Y,Size);
   for(int K=0;K<5;K++){
    auto Leaf=[&](int X){return Point(I+Size*cos(X*1.257),Y+Size*sin(X*1.257),-.07);};
    Quad(Leaf(K),Leaf(K+1),Crown,Crown,J%2?0x6d803e:0x8a9347,.65+.1*K,1.35);
   }
  }
 }

}
