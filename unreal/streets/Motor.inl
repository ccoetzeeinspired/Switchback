// Form the body from transverse sections, with a raked windscreen, waist
// crease, sculpted bonnet and bumpers. X is the direction of travel.
void FStreetBatch::Motor(const FStreetVisit& Visit,double Remaining,double Gap){
 Frame(Visit.Anchor-Visit.Forward*(100.*Remaining),Visit.Forward,Gap<38.);
 const uint32 K=Visit.Key;
 const bool Van=K%9==1,Tall=Van||K%3==2,Active=Visit.Role==EStreetRole::Queue;
 const uint32 Swatches[]={0xebe9df,0x273339,0x989998,0x1c4b62,0xb12d22,0xabb8bd,0xf8f5ed,
  0x34505b,0xe5e5da,0x7b888b,0xd19438,0x384149,0x738986,0x50484a,0xbbc8cd,0x1f2631};
 const uint32 Paint=Van?0xf2efe4:Swatches[(K>>5)&15],Trim=0x202528;
 const double Roof=Van?2.08:Tall?1.65:1.433,Waist=Van?1.12:Tall?1.042:.921;
 const double Tail=Van?-2.32:Tall?-2.21:-2.05,Nose=Van?2.24:Tall?2.18:2.11;
 const double Rear=Tail+(Van?.145:Tall?.46:.73),Top=Van?.82:Tall?.55:.43;
 const double Cowl=Van?1.51:1.2,D0=Tall?.349:.323;
 struct FPanel {double At,Belt,Width,Crown,Edge;};
 const FPanel Rows[]={
  {Tail,.76,.801,.78,.74},{Tail+.062,Waist-.052,.863,Waist-.035,.79},
  {Rear,Waist,.884,Roof-.099,.709},{Rear+.35,Waist,.903,Roof-.017,.714},
  {Top-.27,Waist-.015,.899,Roof+.005,.701},{Top,Waist-.022,.894,Roof-.046,.691},
  {Cowl,Waist-.049,.882,Waist+.003,.805},{Nose-.256,Waist-.14,.852,Waist-.086,.787},
  {Nose-.045,Waist-.22,.778,Waist-.17,.698},{Nose,.52,.753,.54,.721}
 };
 const int N=UE_ARRAY_COUNT(Rows);
 auto Rail=[&](int J,int R,double S){
  const auto& F=Rows[J];
  switch(R){
   case 0:return P(F.At,F.Width*.945*S,.205);
   case 1:return P(F.At,F.Width*S,.324);
   case 2:return P(F.At,F.Width*1.009*S,F.Belt-.082);
   case 3:return P(F.At,F.Width*.977*S,F.Belt);
   case 4:return P(F.At,F.Edge*S,F.Crown-.063);
   default:return P(F.At,0,F.Crown);
  }
 };
 for(double S:{-1.,1.}){
  for(int J=0;J<N-1;J++)for(int R=0;R<5;R++){
   const bool Glass=(R==3&&J>=2&&J<=5&&!(Van&&J<4))||
    (R==4&&(J==5||(!Van&&J==1)));
   const bool Rocker=R==0&&(Tall||J==0||J>=7);
   Quad(Rail(J,R,S),Rail(J+1,R,S),Rail(J+1,R+1,S),Rail(J,R+1,S),
    Glass?0x101d24:Rocker?Trim:Paint,Glass?48:Rocker?0:47);
  }
  // Sill, A and C pillars, paired belt-line highlights and dark rubber seals.
  for(int J=2;J<5;J++){
   Tube(Rail(J,4,S),Rail(J+1,4,S),.037,.035,Paint,47,5);
   Tube(Rail(J,4,S)-Z*4.,Rail(J+1,4,S)-Z*4.,.017,.019,Trim,0,4);
   Tube(Rail(J,3,S)+Y*(S*.93),Rail(J+1,3,S)+Y*(S*.93),.014,.013,0x9ca4a5,47,4);
  }
  const FVector Quarter=FMath::Lerp(Rail(2,3,S),Rail(3,3,S),.68);
  Quad(Rail(2,3,S)+Y*S,Quarter+Y*S,Rail(3,4,S)+Y*S,Rail(2,4,S)+Y*S,Paint,47);
  Tube(Quarter+Y*S,Rail(3,4,S)+Y*S,.026,.028,Trim,0,5);
  Tube(Rail(5,4,S),Rail(6,3,S),.071,.048,Paint,47,6);
  Tube(Rail(6,4,S),Rail(5,4,S),.037,.038,Trim,0,4);
  for(int J:{2,5,6})Tube(Rail(J,3,S),Rail(J,4,S),.044,.032,Paint,47,5);
  for(int J=2;J<6;J++)Tube(Rail(J,3,S),Rail(J+1,3,S),.018,.018,Trim,0,4);
  const auto Pillar0=FMath::Lerp(Rail(3,3,S),Rail(4,3,S),.77);
  const auto Pillar1=FMath::Lerp(Rail(3,4,S),Rail(4,4,S),.77);
  Tube(Pillar0,Pillar1,.072,.061,Trim,0,5);
  Tube(P(1.,.844*S,Waist),P(.932,.994*S,Waist+.078),.033,.024,Trim,0,5);
  Oval(P(.922,.993*S,Waist+.087),.085,.108,.059,Paint,47);
  const double High=Waist-.293;
  Box(P(Nose-.091,.568*S,High),.194,.393,.149,Trim,47);
  Box(P(Nose+.009,.559*S,High),.014,.321,.092,0xa4acae,48);
  Box(P(Nose+.019,.555*S,High+.033),.013,.345,.023,0xf6ead6,Active?50:47);
  Box(P(Nose+.018,.731*S,High-.004),.014,.027,.082,0xfda433);
  Box(P(Nose-.005,.626*S,.311),.082,.22,.059,Trim);
  Tube(P(Nose-.24,.593*S,Waist-.130),P(Cowl,.686*S,Waist-.023),.022,.019,Paint,47,5);
  Box(P(Tail+.015,.678*S,.712),.13,.263,.145,0xa51015,Active&&Remaining<2.?49:47);
  if(Fine){
   const FVector Start0=Pillar0+Y*(S*2.);
   Tube(Start0,P(-.24,.913*S,.368),.005,.006,Trim,0,4);
   Box(P(Nose+.026,.58*S,High-.006),.01,.132,.043,0xebe9dc,47);
   for(int I=0;I<4;I++){
    Box(P(Tail-.027,S*(.043+.038*I),.575),.015,.018,.045,0x353532);
    Box(P(Nose+.062,S*(.043+.038*I),.48),.014,.018,.043,0x353532);
   }
   Box(P(Tail+.012,.66*S,.71),.151,.19,.037,0xe9d9c6);
   for(double L:{-.973,.04})Box(P(L,.916*S,Waist-.11),.162,.017,.026,0xb2b3af,47);
   Box(P(-.08,.908*S,.314),2.03,.019,.044,Trim);
   if(Tall&&!Van)Tube(P(Rear+.26,.586*S,Roof+.027),P(Top-.09,.586*S,Roof+.027),.023,.023,0x363a3c);
  }
  for(double Hub:{Tail+.78,Nose-.81}){
   const FVector Core=P(Hub,S*.853,D0);
   const FVector Normal=Y*S;
   const int Count=Fine?24:12;
   auto Ring=[&](double R,double A){return Core+(X*cos(A)+Z*sin(A))*(100.*R);};
   auto Disc=[&](double Depth,double R,double R2,uint32 Dye,int Layer){
    const FVector Offset=Normal*Depth;
    for(int I=0;I<Count;I++){
     const double A=I*(2*SBStreet::Pi/Count),B=A+(2*SBStreet::Pi/Count);
     Quad(Ring(R,A)+Offset,Ring(R,B)+Offset,Ring(R2,B)+Offset,Ring(R2,A)+Offset,Dye,Layer);
    }
   };
   Tube(Core-Normal*12.,Core+Normal*9.,D0,D0,0x1f2022,0,Count);
   Disc(9.,D0,.217,0x242225,0);Disc(9.2,.219,.195,0xb7b8b4,47);
   Disc(9.4,.196,0.,0x434344,0);
   if(Fine){
    for(int I=0;I<Count/2;I++){
     const double A=I*(2*SBStreet::Pi/Count);
     Tube(Ring(D0+.018,A)+Normal*6.,Ring(D0+.018,A+2*SBStreet::Pi/Count)+Normal*6.,.021,.021,Trim,0,4);
    }
    for(int I=0;I<7;I++){
     const double A=I*(2*SBStreet::Pi/7)+Remaining/D0;
     const FVector F=Normal*10.;
     Quad(Ring(.038,A-.29)+F,Ring(.038,A+.29)+F,Ring(.202,A+.177)+F,Ring(.202,A+.009)+F,0xc8c6c2,47);
    }
    Disc(10.2,.069,0.,0x888985,47);
   }
  }
 }
 for(int End:{0,N-1}){
  for(int R=0;R<4;R++)Quad(Rail(End,R,-1),Rail(End,R,1),Rail(End,R+1,1),Rail(End,R+1,-1),Paint,47);
  Quad(Rail(End,4,-1),Rail(End,4,1),Rail(End,5,1),Rail(End,5,-1),Paint,47);
 }
 Box(P(Nose,.0,.447),.057,1.02,.234,0x212529);
 if(Fine)for(int J=0;J<4;J++)Box(P(Nose+.031,0.,.365+.051*J),.012,1.,.009,0x878a87,47);
 Box(P(Nose+.048,0.,.474),.022,.435,.105,0xdcdad3);
 Box(P(Tail-.01,0.,.569),.023,.441,.109,0xebe3cb);
 Box(P(-.044,0.,.214),3.79,1.58,.057,Trim);
}
