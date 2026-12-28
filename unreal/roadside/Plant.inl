// The tile index and frame clock must never affect the plant sequence.
const FVector RsWorld=Local(0,0,0);
const uint32 RsSeed=uint32(FMath::FloorToInt(RsWorld.X*.02))*73856093u ^
 uint32(FMath::FloorToInt(RsWorld.Y*.02))*19349663u ^ uint32(S)*83492791u;
FRandomStream RsRandom(int32(RsSeed^0x4d51u));
auto RsDraw=[&](double L0,double H0){return L0+(H0-L0)*RsRandom.FRand();};
auto RsAdd=[&](int Id0,double X0,double R0,double Size0,double Stretch0,double Sink0){
 const double Z0=RsSite.Paved?.148:(Cape?-.047:-.048-.045*(R0-4.105));
 StationPlants.Plant(Corridor.Get(),Id0,Local(X0,R0,Z0-Sink0),Size0,Stretch0,RsDraw(-180.,180.));
};
if(RsSite.Paved){
 if(RsTree){
  for(int K0=0;K0<6;K0++){
   const double A0=K0*1.0472;
   RsAdd(K0%2==0?10:2,.49*cos(A0),6.65+.24*sin(A0),RsDraw(.31,.66),.95,.021);
  }
 }else if(!Mapped.Crossing&&RsRandom.FRand()<.16f){
  // Occasional weeds in the joint behind the kerb.
  RsAdd(0,RsDraw(.15,1.82),4.614,.079,.71,.012);
 }
}else{
 const bool RsThin=RsSite.Stone||RsSite.Retain;
 const double RsWave=.5+.28*sin(.066*I+S)+.22*cos(.21*I);
 const double RsLimit=RsThin?(RsSite.Stone?4.17:4.516):Cape?4.986:5.174;
 const bool RsRocky=RsSite.Bare||RsBank>1.7;
 // Stone chips at the transition to tar. Sizes vary with exposed terrain.
 const int RsNum=RsRandom.RandRange(1,RsRocky?10:5);
 for(int K0=0;K0<RsNum;++K0){
  const double Peb0=RsDraw(.032,RsRocky?.187:.091);
  const double Spot0=RsDraw(4.134,RsLimit);
  RsAdd(7+(K0%2),RsDraw(.01,1.99),Spot0,Peb0,.77,Peb0*.19);
 }
 if(!RsSite.Stone){
  const int RsN=int((RsSite.Bare?3.:9.)*(.27+RsWave));
  for(int K0=0;K0<RsN;K0++){
   const double X0=RsDraw(0.,2.),R0=RsDraw(4.21,RsLimit),Size0=RsDraw(.086,.34);
   RsAdd(K0%3?0:1,X0,R0,Size0,1.,.009);
  }
  if(!RsThin&&RsRocky&&RsRandom.FRand()<.44f){
   const double Width0=RsDraw(.39,RsSite.Beam?.83:1.47);
   RsAdd(9,RsDraw(0.,2.),RsLimit,Width0,RsDraw(.62,1.39),.17*Width0);
  }
  if(!RsThin){
   const int Patch0=int((RsSite.Bare?.98:3.1)*RsWave+RsRandom.FRand());
   for(int K0=0;K0<Patch0;K0++){
    const double X0=RsDraw(0.,2.),R0=RsDraw(4.48,RsLimit);
    const double Pick0=RsRandom.FRand();
    const int Spec0=RsSite.CapeScrub&&Pick0<.43?(K0%2?11:5):
      RsSite.CapeScrub&&Pick0<.67?6:RsSite.Wood&&Pick0<.57?10:
      !RsSite.Bare&&Pick0>.85?4:(K0%2?3:2);
    const double W0=Spec0==4?RsDraw(.163,.346):RsDraw(.326,.88);
    RsAdd(Spec0,X0,R0,W0,RsDraw(.73,1.19),Spec0==6?.007:.032);
   }
  }
 }
}
