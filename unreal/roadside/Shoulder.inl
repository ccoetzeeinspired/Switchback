// Two metres between the same frames as the painted deck. Red is occlusion,
// green is a finish mask, blue local transverse/vertical metres in [0,8].
// Avoid large UV coordinates on long rides. Every longitudinal period divides 256.
auto RsPanel=[&](int KindId,double R0,double R1,double H0,double H1,double U0,double U1,int Dark=255,int Finish=0){
 SetSurface(KindId);
 Quad(Local(0,R0,H0),Local(2,R0,H0),Local(2,R1,H1),Local(0,R1,H1),0xffffff);
 const int At0=UV.Num()-4;
 for(int J0=0;J0<4;++J0){
  UV[At0+J0].Y=(I&255)+(J0==1||J0==2?2.:0.);
  C[At0+J0]=FColor(Dark,Finish,FMath::Clamp(int((J0<2?U0:U1)*31.875+.5),0,255));
 }
};
auto RsAcross=[&](double X0,double R0,double R1,double H0,double H1,uint32 Tone0){
 Quad(Local(X0,R0,H0),Local(X0,R1,H0),Local(X0,R1,H1),Local(X0,R0,H1),Tone0);
};
auto RsFlank=[&](double R0,double X0,double X1,double H0,double H1,uint32 Tone0){
 Quad(Local(X0,R0,H0),Local(X1,R0,H0),Local(X1,R0,H1),Local(X0,R0,H1),Tone0);
};
auto RsFlat=[&](double X0,double X1,double R0,double R1,double H0,uint32 Tone0){
 Quad(Local(X0,R0,H0),Local(X1,R0,H0),Local(X1,R1,H0),Local(X0,R1,H0),Tone0);
};
const bool RsNear=I>=Start-114&&I<Start+304;
if(RsSite.Paved){
 // Runoff channel, battered kerb face with a rounded arris and stone cap.
 RsPanel(29,3.956,4.29,Camber(3.956)+.002,-.044,.02,.354,148,55);
 RsPanel(29,4.29,4.33,-.051,.11,.35,.51,187);
 RsPanel(29,4.33,4.347,.11,.137,.51,.54,245);
 RsPanel(29,4.347,4.37,.137,.144,.54,.57,255);
 RsPanel(29,4.37,4.59,.144,.144,.57,.79,247);
 RsPanel(29,4.59,4.61,.144,.135,.79,.81,191);
 RsPanel(28,4.61,10.7,.135,.135,0.,6.09,255,RsWarm?214:0);
 if(RsNear){
  SetSurface(0);
  if(Mapped.Crossing||Mapped.Signal){
   SetSurface(33);
   RsFlat(.10,1.90,4.62,5.27,.14,0xeeb652);
  }else if((I+S*6)%24==0){
   RsFlat(.12,.98,3.983,4.28,-.031,0x49443e);
   RsFlat(.148,.952,4.007,4.255,-.029,0x191c1b);
   for(int Bar0=0;Bar0<16;Bar0++){
    const double Xa=.156+.05*Bar0;
    RsFlat(Xa,Xa+.019,4.008,4.254,-.023,0x686258);
    RsAcross(Xa,4.008,4.254,-.029,-.023,0x383430);
   }
   for(double Rib0:{4.078,4.17})RsFlat(.14,.96,Rib0,Rib0+.014,-.021,0x777264);
   RsFlank(4.285,.18,.92,-.031,.028,0x282726);
  }
  if(RsTree){
   // Tree grille straddles the station. It sits beneath the existing trunk.
   RsFlat(-.81,.81,5.84,7.46,.141,0x413d35);
   RsFlat(-.765,.765,5.89,7.41,.145,0x1e221e);
   for(int Slat0=-12;Slat0<=12;Slat0++){
    const double X0=.06*Slat0;
    RsFlat(X0,X0+.026,5.88,6.35,.149,0x645f50);
    RsFlat(X0,X0+.026,6.95,7.42,.149,0x645f50);
   }
  }
 }
}else if(!RsSite.Bridge){
 // A coarse, slightly irregular edge that interlocks with the compacted gravel.
 const double RsEnd=Cape?5.03:5.3;
 const int RsDry=RsSite.Bare?255:RsSite.Wood?0:RsSite.CapeScrub?134:54;
 RsPanel(32,4.105,RsEnd,-.048,Cape?-.047:-.102,0.,RsEnd-4.105,255,RsDry);
}
if(RsSite.Beam){
 // Folded W profile, returned edge, lapped plate, galvanised I-section posts.
 const double RsFold[][3]={
  {4.31,.407,107},{4.255,.411,203},{4.177,.455,163},{4.17,.488,253},
  {4.244,.539,129},{4.244,.575,145},{4.17,.625,236},{4.177,.661,253},
  {4.255,.706,232},{4.325,.718,255},{4.326,.694,115}};
 for(int Rib0=1;Rib0<11;Rib0++){
  const auto& Lo0=RsFold[Rib0-1];
  const auto& Hi0=RsFold[Rib0];
  RsPanel(27,Lo0[0],Hi0[0],Lo0[1],Hi0[1],Lo0[1]*4.,Hi0[1]*4.,int(Hi0[2]));
 }
 if(I%4==0){
  SetSurface(0);
  RsFlank(4.29,.035,.18,-.118,.704,0x798182);
  RsFlank(4.46,.035,.18,-.118,.69,0x666e74);
  RsAcross(.106,4.29,4.46,-.118,.702,0x838e92);
  RsFlat(.035,.18,4.29,4.46,.696,0xadb6b4);
  if(RsNear){
   RsFlank(4.236,.025,.198,.526,.587,0x7d8789);
   for(double Pin0:{.054,.158}){
    RsFlank(4.225,Pin0-.015,Pin0+.015,.54,.573,0x42484c);
    RsFlank(4.221,Pin0-.01,Pin0+.01,.547,.571,0xd3d6d0);
   }
   RsAcross(.027,4.18,4.32,.683,.811,0x3d4142);
   RsAcross(.021,4.193,4.307,.7,.799,S<0?0xf6a140:0xf4eed7);
   RsAcross(.016,4.205,4.295,.718,.731,0xffdb8a);
  }
 }
}
if(RsSite.Stone){
 RsPanel(31,4.2,4.2,-.09,.707,0,.797,255,205);
 RsPanel(31,4.66,4.66,-1.2,.707,0,1.907,202,205);
 RsPanel(29,4.16,4.16,.70,.79,.1,.19,190);
 RsPanel(29,4.16,4.19,.79,.812,.19,.22);
 RsPanel(29,4.19,4.655,.812,.812,.22,.685,243);
 RsPanel(29,4.655,4.682,.812,.78,.685,.72,225);
 RsPanel(29,4.682,4.682,.78,.7,.72,.80,181);
 SetSurface(0);
 RsAcross(.006,4.205,4.655,-.07,.79,0x877560);
 if(I%10==0){
  RsAcross(-.011,4.113,4.247,.702,.85,0x55514a);
  RsAcross(-.014,4.121,4.231,.72,.83,0xffb74b);
 }
}
if(RsSite.Retain){
 auto RsTop=[](double Rise0){return FMath::Clamp((Rise0-4.8)*.26,0.,3.6);};
 const double H0=RsTop(RsBank),H1=RsTop(RsNext);
 const FVector RsA=Local(0,4.55+H0*.13,H0-.066),RsB=Local(2,4.55+H1*.13,H1-.066);
 SetSurface(31);
 Quad(Local(0,4.55,-.112),Local(2,4.55,-.112),RsB,RsA,0xffffff);
 for(int J0=0;J0<4;++J0){
  const bool RsLast=J0==1||J0==2;
  UV[UV.Num()-4+J0].Y=(I&255)+(RsLast?2:0);
  C[C.Num()-4+J0]=FColor(255,0,J0<2?0:int(((RsLast?H1:H0)+.046)*31.875+.5));
 }
 SetSurface(2);
 Quad(RsA,RsB,Local(2,7.,H1*.72-.066),Local(0,7.,H0*.72-.066),0x8e8b5b);
 Quad(Local(0,7.,H0*.72-.066),Local(2,7.,H1*.72-.066),Local(2,7.,-2.),Local(0,7.,-2.),0x686351);
}
SetSurface(0);
if(RsNear&&!RsCrowd&&!RsSite.Bridge&&!RsSite.Snow){
 #include "Plant.inl"
}
