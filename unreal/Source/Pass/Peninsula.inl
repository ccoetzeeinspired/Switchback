// Terrain pass. Work in projected metres and convert to centimetres at the mesh boundary.
const FVector2D Base(Origin.X/100,Origin.Y/100);
auto Position=[](FVector2D P,double Z){return FVector(P.X,P.Y,Z)*100;};
auto SeaPoint=[&](double X,double Y){return Position(Base+FVector2D(X,Y),-.55);};
Quad(SeaPoint(-18000,-18000),SeaPoint(-18000,18000),SeaPoint(18000,18000),SeaPoint(18000,-18000),SunMode==1?0x518eab:SunMode==2?0x44658a:0x137e99,1,1.24);
FRandomStream Swell(742);
for(int J=0;J<2200;J++){
 double X=Swell.FRandRange(-2200,2200),Y=Swell.FRandRange(-2200,2200),W=Swell.FRandRange(5,40);
 FVector P=Position(FVector2D(FMath::GridSnap(Base.X,1000.)+X,FMath::GridSnap(Base.Y,1000.)+Y),.14);
 FVector Across(W*100,W*13,0),Along(0,130,0);
 Quad(P,P+Across,P+Across+Along,P+Along,SunMode==1?0xffcf93:0xa1e5e4,Swell.FRandRange(.53f,.93f));
}
// Dense near the road, coarse towards the horizon. Anchor every ring to projected
// coordinates, keeping terrain samples stationary as each 128 metre section rolls.
const FVector2D Anchor(FMath::GridSnap(Base.X,96.),FMath::GridSnap(Base.Y,96.));
constexpr int HalfGrid=104, Side=HalfGrid*2+1, Inner=52;
double Axis[Side];
for(int J=-HalfGrid;J<=HalfGrid;J++){
 const int K=FMath::Abs(J);
 const double Offset=K<=Inner?K*8.:K<=80?416.+(K-Inner)*48.:1760.+(K-80)*384.;
 Axis[J+HalfGrid]=J<0?-Offset:Offset;
}
struct FPassCell{FVector Vertex;int Cover;};
TArray<FPassCell> Cells;
Cells.Reserve(Side*Side);
for(double Y:Axis)for(double X:Axis){
 const FVector2D XY=Anchor+FVector2D(X,Y);
 int Cover;
 const double Z=Ground(XY,&Cover);
 Cells.Add(FPassCell{Position(XY,Z<.25?-2.:Z),Cover});
}
// Find a continuous envelope for the cutting. A steeper falloff towards
// distant slopes avoids the saw-tooth walls of a hard distance cutoff.
for(int J=FMath::Max(-42,Start-720);J<=FMath::Min(int(Length)+42,Start+840);J+=6){
 const FVector2D P=Center(J)-Anchor;
 const double RoadZ=Height(J);
 const int X=HalfGrid+FMath::RoundToInt(P.X/8.),Y=HalfGrid+FMath::RoundToInt(P.Y/8.);
 for(int B=FMath::Max(HalfGrid-Inner-3,Y-18);B<=FMath::Min(HalfGrid+Inner+3,Y+18);B++){
  const double DY=Axis[B]-P.Y;
  for(int A=FMath::Max(HalfGrid-Inner-3,X-18);A<=FMath::Min(HalfGrid+Inner+3,X+18);A++){
   double& Z=Cells[B*Side+A].Vertex.Z;
   if(Z<=(RoadZ-1.6)*100)continue;
   const double DX=Axis[A]-P.X, D2=DX*DX+DY*DY;
   if(D2>20736.)continue;
   const double Fall=FMath::Max(0.,sqrt(D2)-14.);
   Z=FMath::Min(Z,100*(RoadZ-1.6+Fall*(.58+.014*Fall)));
  }
 }
}
const uint32 LandTones[]={0x939657,0x426c4c,0xb0a18c,0xb09575,0x689991,0x99a059,0xdedfd6,0x69947e};
auto BlendTone=[](uint32 A,uint32 B,double Weight){
 const double W=FMath::Clamp(Weight,0.,1.);
 auto Mix=[&](int Bits){
  const double U=(A>>Bits)&255,V2=(B>>Bits)&255;
  return uint32(U+(V2-U)*W+.5)<<Bits;
 };
 return Mix(16)|Mix(8)|Mix(0);
};
for(int J=0;J<Side-1;J++)for(int I=0;I<Side-1;I++){
 const int K=J*Side+I;
 const FVector A=Cells[K].Vertex,B=Cells[K+1].Vertex,D=Cells[K+Side+1].Vertex,E=Cells[K+Side].Vertex;
 if(FMath::Max(FMath::Max(A.Z,B.Z),FMath::Max(D.Z,E.Z))<0)continue;
 const FVector N=FVector::CrossProduct(D-A,E-B).GetSafeNormal();
 const double Range=FMath::Max(FMath::Abs(Axis[I]),FMath::Abs(Axis[J]));
 double Light=FMath::Clamp(.82+.35*N.X-.27*N.Y+.17*N.Z,.55,1.22);
 const uint32 NearColor=BlendTone(LandTones[Cells[K].Cover],LandTones[Cells[K+Side+1].Cover],.42);
 uint32 Hex=BlendTone(NearColor,0xa58c75,(.98-N.Z)*4.1);
 const double Haze=Range/(Range+3300.);
 Hex=BlendTone(Hex,0xadc2cb,Haze);Light+=(1.-Light)*Haze;
 Quad(A,B,D,E,Hex,Light);
}
// Cache the road basis per two metres. All edges, including the lane paint and
// shoulders, share the same section endpoints. Units here are centimetres.
struct FPassFrame {
 FVector CenterCm, RightCm;
 FVector At(double Y,double Z) const {return CenterCm+RightCm*Y+FVector(0,0,Z*100);}
};
auto FrameAt=[&](double D){
 const auto P=Center(D);
 const auto Along=(Center(D+3)-Center(D-3)).GetSafeNormal();
 return FPassFrame{Position(P,Height(D)),FVector(-Along.Y,Along.X,0)*100};
};
const FVector Lift(0,0,100);
auto ToGrid=[](FVector P){return FVector2D(P.X*.01,P.Y*.01);};
// An irregular eight-sided crown with shaded sides and a sunlit cap.
// Precomputed unit circle avoids per-leaf trigonometry.
const FVector Circle[]={{1,0,0},{.707,.707,0},{0,1,0},{-.707,.707,0},{-1,0,0},{-.707,-.707,0},{0,-1,0},{.707,-.707,0},{1,0,0}};
auto Crown=[&](FVector P,double RadiusM,double Tall,uint32 Color,int Step){
 const FVector Peak=P+Lift*Tall;
 for(int J=0;J<8;J+=Step){
  auto Rim=[&](int Index,double Ratio){
   const FVector Unit=Circle[Index];
   const double R=RadiusM*Ratio*100;
   return FVector(Unit.X*R,Unit.Y*R*.84,0);
  };
  const FVector A=P+Rim(J,.97)+Lift*(Tall*.32),B=P+Rim(J+Step,.97)+Lift*(Tall*.32);
  const FVector D=Peak+Rim(J+Step,.54)-Lift*(Tall*.22),E=Peak+Rim(J,.54)-Lift*(Tall*.22);
  const double Face=.84+.16*Circle[J].X-.11*Circle[J].Y;
  Quad(P,A,B,P,Color,Face*.57,1.14);
  Quad(A,B,D,E,Color,Face,1.18);
  Quad(E,D,Peak,Peak,Color,Face*1.28);
 }
};
const int FirstStation=FMath::Max(-42,Start-224);
FPassFrame From=FrameAt(FirstStation);
for(int I=FirstStation;I<FMath::Min(int(Length)+42,Start+1120);I+=2){
 const FPassFrame To=FrameAt(I+2.);
 const bool Close=I>=Start-96&&I<Start+378;
 auto Strip=[&](double A,double B,double Z,double W,uint32 Color,double F=1.){
  Quad(From.At(A,Z),To.At(A,Z),To.At(B,W),From.At(B,W),Color,F);
 };
 const double Wear=.99+.009*cos(I*.24)+.004*cos(I*1.3);
 Strip(-5.12,5.12,-.045,-.045,0xbeaa87);
 Strip(-3.94,3.94,0,0,0x545e69,Wear);
 if(Close){
  for(double Lane:{-2.55,-1.03,1.03,2.55})Strip(Lane,Lane+.24,.006,.006,0x515b66,Wear);
 }
 if(I%6==0)Strip(-.062,.062,.016,.016,0xf8f2da);
 const double GroundHere=Ground(ToGrid(From.CenterCm));
 for(int S:{-1,1}){
  FRandomStream Scatter(I*7+S*853+631);
  const double Y=double(S);
  auto Local=[&](double X,double R,double Z){return FMath::Lerp(From.At(R*Y,Z),To.At(R*Y,Z),X*.5);};
  auto Panel=[&](double X,double A,double B,double L,double H,uint32 Color){
   Quad(Local(X,A,L),Local(X,B,L),Local(X,B,H),Local(X,A,H),Color);
  };
  auto Front=[&](double R,double A,double B,double L,double H,uint32 Color){
   Quad(Local(A,R,L),Local(B,R,L),Local(B,R,H),Local(A,R,H),Color);
  };
  int Cover;
  const double Bank=Ground(ToGrid(From.At(26*Y,0)),&Cover)-GroundHere;
  const bool Urban=Cover==2&&FMath::Abs(Bank)<6.;
  const bool Rail=Bank< -3.||Cover==4;
  Strip(3.53*Y,3.65*Y,.015,.015,0xffc15b);
  Strip(3.94*Y,4.17*Y,.001,-.04,0x766f62);
  // Endpoints are independent of segment classification so adjacent banks meet.
  auto Rim=[&](const FPassFrame& Frame,int X,int L,double BaseLevel){
   if(!L)return Frame.At(5*Y,-.055);
   const auto XY=ToGrid(Frame.At((5+L*4)*Y,0));
   const double Edge=Ground(XY),BaseZ=Frame.CenterCm.Z*.01;
   double Z=BaseZ+FMath::Clamp(Edge-BaseLevel,-8.*L,3.*L);
   if(L==4)Z=FMath::Min(Edge,BaseZ+4.)-1.5;
   else Z+=.44*sin(X*.32+L*2)+.19*cos(X*2);
   return Position(XY,Z);
  };
  const double GroundNext=Ground(ToGrid(To.CenterCm));
  FVector Left=From.At(5*Y,-.055),Right=To.At(5*Y,-.055);
  for(int L=1;L<=4;L++){
   const FVector NextLeft=Rim(From,I,L,GroundHere),NextRight=Rim(To,I+2,L,GroundNext);
   const FVector N=FVector::CrossProduct(NextRight-Left,NextLeft-Right).GetSafeNormal();
   const double Shade=.9+Y*(.21*N.X-.13*N.Y)+.06*sin(I*.15+L);
   const uint32 Tone=Bank>4?(L%2?0xab896f:0xb59b7e):Urban?0xbcae91:Cover==1?0x5f7646:0x939956;
   Quad(Left,Right,NextRight,NextLeft,Tone,Shade,1.06);
   Left=NextLeft;Right=NextRight;
  }
  Strip(4.96*Y,4.96*Y,-.05,-65,0x85664d);
  if(Rail){
   Strip(4.24*Y,4.24*Y,.44,.69,0x8998a1);
   Strip(4.24*Y,4.4*Y,.69,.69,0xede9d9);
   if(Close)Strip(4.22*Y,4.22*Y,.51,.55,0x69757b);
   if(I%4==0){
    Front(4.29,0,.15,-.05,.78,0x535a5d);
    Panel(0,4.2,4.4,0,.78,0xb3b7b4);
    Panel(-.01,4.19,4.37,.66,.8,0xff7127);
   }
  }
  if(Urban){
   // Pavement, kerb and short shopfronts. Rigid buildings stay upright on grades.
   Strip(4.5*Y,4.5*Y,-.04,.14,0x978f7c);
   Strip(4.5*Y,9.8*Y,.14,.14,0xcfbfa6);
   if(I%20==0){
    const int Levels=Scatter.RandRange(1,4);
    const double Top=Levels*3.1+.5;
    const uint32 Paint[]={0xe3d5b9,0xd39c7b,0x9eadac,0xede1cd,0xd4b466};
    const uint32 Wall=Paint[Scatter.RandRange(0,4)];
    const bool Gable=Levels<3;
    const FVector Along=FVector::CrossProduct(From.RightCm,Lift)*.01;
    auto House=[&](double X,double R,double H){return From.At(R*Y,H)+Along*X;};
    auto Facade=[&](double X,double W,double R,double Bottom,double H,uint32 Finish){
     Quad(House(X,R,Bottom),House(X+W,R,Bottom),House(X+W,R,H),House(X,R,H),Finish);
    };
    Facade(-8,16,9.,-4,Top,Wall);
    Facade(-8,16,20.,-4,Top,Wall);
    Facade(-8,16,8.95,-2,.8,0x897967);
    for(double End:{-8.,8.}){
     Quad(House(End,9,-4),House(End,20,-4),House(End,20,Top),House(End,9,Top),Wall,.73);
     if(Gable)Quad(House(End,9,Top),House(End,20,Top),House(End,14.5,Top+2),House(End,14.5,Top+2),Wall,.83);
    }
    const double Ridge=Top+(Gable?2.:.03);
    for(double Eave:{8.6,20.4}){
     Quad(House(-8.3,Eave,Top),House(8.3,Eave,Top),House(8.3,14.5,Ridge),House(-8.3,14.5,Ridge),Gable?0x9b5c42:0x677780,Eave<10?.88:1.08);
    }
    Facade(-8.25,16.5,8.62,Top-.23,Top,0x574e43);
    if(Close){
     for(int FloorIndex=0;FloorIndex<Levels;FloorIndex++){
      double Level=FloorIndex*3.1;
      for(int Bay=-2;Bay<=2;Bay++){
       double X=Bay*3.-.88;
       const bool Door=Bay==0&&FloorIndex==0;
       double Bottom=Level+(Door?.04:.92);
       const uint32 Glass=SunMode==2&&Scatter.FRand()<.5?0xffcd77:0x385160;
       Facade(X-.12,2.,8.89,Bottom-.1,Level+2.58,0xede4cc);
       Facade(X,1.76,8.85,Bottom,Level+2.45,Door?0x295355:Glass);
       Facade(X+.81,.1,8.81,Bottom,Level+2.45,0xd2c7af);
      }
     }
     Quad(House(-7.,8.85,3.13),House(7.,8.85,3.13),House(7.,7.64,2.87),House(-7.,7.64,2.87),0x2d7874);
     Facade(-7.,14.,7.64,2.65,2.87,0x1b5654);
    }
   }
   if(Close&&I%40==8){
    Front(5.3,0,.14,.11,5.7,0x334444);
    Panel(0,5.22,5.4,.11,5.7,0x53595b);
    Panel(.04,3.9,5.31,5.55,5.7,0x4e5c60);
    Panel(.04,3.71,4.3,5.38,5.55,SunMode==2?0xffcc67:0xe1ddcf);
   }
  }
  if(!Close||Cover==4)continue;
  // Coastal rocks, low fynbos clumps and spreading pine crowns.
  const bool Tree=Urban?I%20==14:Cover==1&&I%8==0;
  if(Tree){
   const double H=Scatter.FRandRange(3.5f,5.4f),Offset=Urban?6.8:6.;
   Front(Offset,-.17,.17,-1.,H,0x62442f);
   Panel(.01,Offset-.16,Offset+.16,-1.,H,0x725b46);
   Crown(Local(0,Offset,H-.64),2.1,1.88,0x385e40,1);
   Crown(Local(1.1,Offset+.4,H-.19),1.6,1.65,0x54764a,2);
   Crown(Local(-.9,Offset+.48,H+.2),1.45,1.74,0x416748,2);
  }else if(!Urban&&Scatter.FRand()<.67f){
   const bool Granite=Bank>3||Cover==3;
   const double Size=Granite?Scatter.FRandRange(.4f,1.15f):Scatter.FRandRange(.24f,.66f);
   const double Offset=Granite?5.45:5.14;
   Crown(Local(0,Offset,-.35),Size,Size*1.34,Granite?0x967358:0x80904c,2);
   Crown(Local(.67,Offset+.1,-.31),Size*.72,Size*1.17,Granite?0xb59a7c:0xa39d54,2);
   if(!Granite&&Size>.46&&I%4==0){
    for(int Stem=0;Stem<3;Stem++){
     const double X=.28*Stem-.28;
     Front(4.93,X,X+.025,-.04,Size+.23,0x52753b);
     Front(4.93,X-.05,X+.07,Size+.15,Size+.35,0xee8446);
     Panel(X,4.86,4.99,Size+.15,Size+.35,0xf0ad42);
    }
   }
  }
 }
 From=To;
}
