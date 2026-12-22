// Synthetic relief for routes without a matching DEM. The GPX supplies the
// road and altitude, never the land cover. Keep geometry in projected metres.
double FloorZ=Height(0),SummitZ=FloorZ;
for(float H:Heights){FloorZ=FMath::Min(FloorZ,double(H));SummitZ=FMath::Max(SummitZ,double(H));}
const auto Unit=[](double X){return FMath::Clamp(X,0.,1.);};
const double Relief=Unit(.00048*SummitZ+.0016*(SummitZ-FloorZ));
const double Seed=fmod(Length*.0021+Height(0)*.037,6.28);
const FVector2D Anchor(FMath::GridSnap(Origin.X*.01,64.),FMath::GridSnap(Origin.Y*.01,64.));
constexpr int Core=64,Half=97,Span=2*Half+1;
double Axis[Span];
for(int J=-Half;J<=Half;J++){
 const int K=FMath::Abs(J);
 Axis[J+Half]=(J<0?-1.:1.)*(K<=Core?K*4.:K<=79?256.+(K-Core)*18.:K<=89?526.+(K-79)*88.:1406.+(K-89)*710.);
}
struct FInlandCell {FVector P;double Distance=1.e9;double RoadHeight=0;};
TArray<FInlandCell> MapCells;
MapCells.SetNum(Span*Span);
// Find the nearest branch of this route, including hairpins. Lower roads
// take precedence at crossings so ground cannot swallow an underpass.
for(int I=FMath::Max(-100,Start-700);I<=FMath::Min(int(Length)+100,Start+1100);I+=4){
 const FVector P=Point(I,0,0)*.01;
 const double X=P.X-Anchor.X,Y=P.Y-Anchor.Y;
 const int A=Half+FMath::RoundToInt(X*.25),B=Half+FMath::RoundToInt(Y*.25);
 for(int J=FMath::Max(0,B-22);J<=FMath::Min(Span-1,B+22);J++){
  for(int K=FMath::Max(0,A-22);K<=FMath::Min(Span-1,A+22);K++){
   auto& Cell=MapCells[J*Span+K];
   const double D2=FMath::Square(Axis[K]-X)+FMath::Square(Axis[J]-Y);
   if(D2<Cell.Distance){
    Cell.RoadHeight=D2<121&&Cell.Distance<121?FMath::Min(Cell.RoadHeight,P.Z):P.Z;
    Cell.Distance=D2;
   }else if(D2<121)Cell.RoadHeight=FMath::Min(Cell.RoadHeight,P.Z);
  }
 }
}
// Low-frequency elevation guides keep relief stationary when Start crosses a
// streaming boundary. Cost stays bounded even on multi-day GPX tracks.
TArray<FVector> Guides;
const int GuideCount=FMath::Clamp(int(Length/180.)+2,2,64);
for(int G=0;G<GuideCount;G++)Guides.Add(Point(double(G)*Length/(GuideCount-1),0,0)*.01);
for(int J=0;J<Span;J++)for(int K=0;K<Span;K++){
 auto& Cell=MapCells[J*Span+K];
 const double X=Anchor.X+Axis[K],Y=Anchor.Y+Axis[J];
 const double Distance=sqrt(Cell.Distance);
 const double Fold=.47*sin(X*.0051+Seed+cos(Y*.0023))+.33*cos(Y*.0067+X*.0038)+.2*sin(Y*.016-X*.013);
 const double Stone=sin(X*.052+Y*.034)*cos(Y*.085)+.48*cos(X*.164-Y*.173);
 const double Ridge=FMath::Abs(Fold+.043*Stone);
 double SumZ=0,Weight=0;
 for(const FVector& Guide:Guides){
  const double W=1./FMath::Square(18000.+FMath::Square(Guide.X-X)+FMath::Square(Guide.Y-Y));
  SumZ+=W*Guide.Z;
  Weight+=W;
 }
 const double BaseZ=SumZ/Weight;
 const double Valley=BaseZ-25.-Relief*37.+(50.+130.*Relief)*Ridge;
 const double Far=Unit((FMath::Max(FMath::Abs(Axis[J]),FMath::Abs(Axis[K]))-390.)/1800.);
 const double Wild=SurveyHeight(FVector2D(X,Y),Valley+Far*(180.+1200.*Relief)*(.18+Ridge));
 const double Bank=FMath::Max(0.,Distance-9.);
 const double Delta=Bank*(.08+Relief*.27)*sin(X*.012+Y*.009+Seed)+Stone*.05*Bank;
 const double Blend=Unit((Distance-25.)/60.);
 const double Z=FMath::Lerp(Cell.RoadHeight-1.55+Delta,Wild,Blend*Blend*(3.-2.*Blend));
 Cell.P=FVector(X,Y,Z)*100;
}
const FVector Up(0,0,100);
const FVector Ring[]={{100,0,0},{50,86.6,0},{-50,86.6,0},{-100,0,0},{-50,-86.6,0},{50,-86.6,0},{100,0,0}};
auto Fir=[&](FVector P,double H,double W,double Tint,bool Broad){
 SetSurface(0);
 for(int A=0;A<6;A++){
  const FVector L=Ring[A]*W,R=Ring[A+1]*W;
  const double Light=Tint*(.86+.0018*Ring[A].X-.0011*Ring[A].Y);
  Quad(P+L*.067-Up*1.6,P+R*.067-Up*1.6,P+R*.045+Up*(.58*H),P+L*.045+Up*(.58*H),0x614633,Light);
  if(Broad){
   const FVector Mid=P+Up*(.63*H),Top=P+Up*(H*.92);
   Quad(Mid+L,Mid+R,Top+R*.56,Top+L*.56,0x6f883b,Light,1.24);
   Quad(Top+L*.56,Top+R*.56,P+Up*H,P+Up*H,0x8b9c47,Light);
   Quad(P+Up*(.35*H),Mid+R,Mid+L,P+Up*(.35*H),0x405927,Light,1.25);
  }else for(int Layer=0;Layer<4;Layer++){
   const FVector Skirt=P+Up*(H*(.22+Layer*.165));
   const double WidthRatio=1.-Layer*.18;
   const FVector Tip=Skirt+Up*(H*(.46-.058*Layer));
   Quad(Skirt+L*WidthRatio,Skirt+R*WidthRatio,Tip,Tip,Layer>1?0x366349:0x244e3d,Light,1.34);
   Quad(Skirt+L*WidthRatio,Skirt+R*WidthRatio,Skirt-Up*(.06*H),Skirt-Up*(.06*H),0x1b382f,Light);
  }
 }
};
for(int J=0;J<Span-1;J++)for(int K=0;K<Span-1;K++){
 const int N=J*Span+K;
 const FVector A=MapCells[N].P,B=MapCells[N+1].P,D=MapCells[N+1+Span].P,E=MapCells[N+Span].P;
 const FVector Normal=FVector::CrossProduct(B-A,E-A).GetSafeNormal();
 const double Shade=.81-.23*Normal.X+.15*Normal.Y+.075*cos(A.X*.00047+A.Y*.00026);
 const double Snow=SummitZ+310.+140.*sin(A.X*.000032+A.Y*.000018);
 const bool Ice=A.Z>Snow*100&&Relief>.57&&Normal.Z>.58;
 const bool Crag=Normal.Z<.76;
 const double Grove=sin(A.X*.00028+Seed)+cos(A.Y*.00041)+.44*cos(A.X*.0008-A.Y*.00023);
 const bool Wood=Grove>(A.Z<60000.?.38:-.52)&&A.Z<185000.;
 SetSurface(Crag?2:6);
 Quad(A,B,D,E,Ice?0xdde7ec:Crag?0x827d75:Wood?0x586632:A.Z>185000.?0xa69870:0x97a84f,Shade);
 if(K<Half-Core||K>=Half+Core||J<Half-Core||J>=Half+Core||Crag||!Wood||MapCells[N].Distance<144.)continue;
 const int32 SX=FMath::RoundToInt(A.X*.0025),SY=FMath::RoundToInt(A.Y*.0025);
 FRandomStream Rand(int32(uint32(SX)*73856093u ^ uint32(SY)*19349663u));
 if(Rand.FRand()>.15+.12*Grove)continue;
 const double H=Rand.FRandRange(6.f,16.f);
 const bool Broad=A.Z<60000.&&Grove<1.6;
 Fir(FMath::Lerp(A,D,double(Rand.FRandRange(.18f,.82f))),H,H*(Broad?.32:.18),.8+Rand.FRand()*.4,Broad);
}
// Roadbed and verge share the exact centreline used by bikes and cameras.
for(int I=FMath::Max(-96,Start-192);I<FMath::Min(int(Length)+96,Start+840);I+=2){
 auto Strip=[&](double A,double B,double Z,double W,uint32 Hex){
  Quad(Point(I,A,Z),Point(I+2,A,Z),Point(I+2,B,W),Point(I,B,W),Hex);
  const int N=UV.Num()-4;
  UV[N].Y=UV[N+1].Y=A;UV[N+2].Y=UV[N+3].Y=B;
 };
 SetSurface(1);Strip(-3.94,3.94,0,0,0x515d68);
 SetSurface(7);if(I%6==0)Strip(-.06,.06,.016,.016,0xfbf8eb);
 for(int S:{-1,1}){
  SetSurface(7);Strip(3.55*S,3.67*S,.015,.015,0xfff7da);
  SetSurface(5);Strip(3.94*S,4.4*S,0,-.055,0xa59579);
  SetSurface(6);Strip(4.4*S,5.3*S,-.055,-.11,0x90a247);
  Strip(5.3*S,8.6*S,-.11,-2.3,0x73813e);
  Strip(8.6*S,8.6*S,-2.3,-130.,0x655a49);
  SetSurface(0);
  if(I%28==0){
   auto Post=[&](double Z,double H,uint32 Colour){
    const FVector Base=Point(I,S*4.62,Z),X=Ring[0]*.055,Y(0,5.5,0);
    for(FVector U:{X,-X}){
     Quad(Base+U+Y,Base+U-Y,Base+U-Y+Up*H,Base+U+Y+Up*H,Colour);
     const FVector Cross(0,U.X,0);
     Quad(Base+X+Cross,Base-X+Cross,Base-X+Cross+Up*H,Base+X+Cross+Up*H,Colour);
    }
   };
   Post(-.12,.75,0xe6e3da);Post(.63,.19,0x252f32);Post(.82,.08,0xff8933);
  }
  FRandomStream R(I*197+S*31);
  for(int M=0;M<7;M++){
   const double H=R.FRandRange(.09f,.42f);
   const FVector Root=Point(I+M*.28,S*R.FRandRange(4.4f,5.3f),-.12);
   for(int A=0;A<3;A++){
    const FVector Leaf=Root+Up*H+Ring[A]*.1;
    Quad(Root-Ring[A]*.13,Root+Ring[A]*.13,Leaf,Leaf,M%2?0xb6bc55:0x768737,.72,1.48);
   }
  }
 }
}
