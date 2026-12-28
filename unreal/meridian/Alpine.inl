// Compare both sides at projected stations, rather than assuming a high
// pass is always treeless, on the same side of the road, or even in Europe.
if(Survey&&Path.Num()>1&&I>=0&&I<Length){
 auto BankAt=[&](double D){
  const FVector2D P0=FVector2D(Point(D,37*S,0))*.01;
  const FVector2D P1=FVector2D(Point(D,-37*S,0))*.01;
  const double Zero=Height(D);
  return .5*(SurveyHeight(P0,Zero)-SurveyHeight(P1,Zero));
 };
 const double Slope0=BankAt(I),Slope1=BankAt(I+2);
 const bool Guard=Slope0< -4.4||Mapped.Bridge();
 const double Alt=Height(I);
 if(Guard){
  SetSurface(0);
  Strip(S*4.23,S*4.23,.41,.69,0x929fa3);
  Strip(S*4.23,S*4.44,.69,.69,0xd1d4d0);
  Strip(S*4.44,S*4.44,.69,.41,0x798589);
  if(RoadClose){
   Strip(S*4.21,S*4.19,.48,.55,0xdadbc9);
   Strip(S*4.19,S*4.23,.55,.59,0x62727b);
  }
  if(I%4==0){
   auto Upright=[&](double Y0,double Y1,double Z,double H,uint32 Tone){
    Quad(Point(I,Y0*S,Z),Point(I,Y1*S,Z),Point(I,Y1*S,H),Point(I,Y0*S,H),Tone);
   };
   Upright(4.28,4.44,-.1,.7,0x637178);
   Quad(Point(I,S*4.44,-.12),Point(I+.14,S*4.44,-.12),Point(I+.14,S*4.44,.69),Point(I,S*4.44,.69),0x566469);
   if(I%16==0)Upright(4.21,4.36,.71,.82,0xf48128);
  }
 }
 if(Slope0>4.8||Slope1>4.8){
  auto HeightOfWall=[](double RiseValue){return FMath::Clamp((RiseValue-4.8)*.26,0.,3.6);};
  const double Hi=HeightOfWall(Slope0),EndHi=HeightOfWall(Slope1);
  auto RockFace=[&](double X,double Y,double Z){
   const double Top=FMath::Lerp(Hi,EndHi,X*.5);
   return Point(I+X,(Y+Top*Z*.14)*S,Top*Z-.085);
  };
  SetSurface(2);
  Quad(RockFace(0,4.55,0),RockFace(2,4.55,0),RockFace(2,4.55,1),RockFace(0,4.55,1),0x68645e);
  Quad(RockFace(0,4.55,1),RockFace(2,4.55,1),RockFace(2,7.,.72),RockFace(0,7.,.72),0x8e8b5b);
  Quad(RockFace(0,7.,.72),RockFace(2,7.,.72),Point(I+2,7*S,-2),Point(I,7*S,-2),0x686351);
  if(RoadClose){
   FRandomStream Stone(11917*I+81*S);
   const int Courses=FMath::Clamp(FMath::RoundToInt((Hi+EndHi)*1.6),1,12);
   constexpr uint32 RockTones[]={0x928976,0x978772,0x77746b,0x87837d,0xb0a591};
   for(int J=0;J<Courses;J++){
    const int Bricks=J%2?3:4;
    for(int K=0;K<Bricks;K++){
     const double L=2.*K/Bricks+.012,R=2.*(K+1)/Bricks-.012;
     const double Z=(J+.035)/Courses,Top=(J+.96)/Courses;
     const double Offset=Stone.FRandRange(4.45f,4.51f);
     const uint32 Tint=RockTones[Stone.RandRange(0,4)];
     const FVector P0=RockFace(L,Offset,Z),P1=RockFace(R,Offset,Z),P2=RockFace(R,Offset,Top),P3=RockFace(L,Offset,Top);
     Quad(P0,P1,P2,P3,Tint,.88,1.1);
     Quad(P3,P2,RockFace(R,4.56,Top),RockFace(L,4.56,Top),Tint,1.17);
    }
   }
  }
  SetSurface(0);
 }else if(RoadClose&&Alt>800.&&I%6==0){
  FRandomStream Meadow(331*I+117*S);
  for(int J=0;J<15;J++){
   const double D0=I+Meadow.FRandRange(.12f,1.92f);
   const FVector Foot=Point(D0,S*Meadow.FRandRange(4.68f,5.15f),-.09);
   const FVector Head=Foot+Up*Meadow.FRandRange(.14f,.43f)+Ring[J%6]*.084;
   const FVector Petal=Ring[(J+2)%6]*.031;
   Quad(Foot-Petal,Foot+Petal,Head,Head,0x6b782c);
   Quad(Head-Petal,Head+Petal,Head+Up*.047,Head+Up*.047,J%3==1?0xeeedda:0xdab33c);
  }
 }
}
