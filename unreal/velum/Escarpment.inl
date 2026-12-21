// Cross-bedded sandstone. Nine beds have independent offsets and step back
// in benches at different rates. Section profiles are evaluated identically
// on either side of a seam, even during an asynchronous chunk replacement.
SetSurface(14);
struct FStrataProfile {
 FVector Nose[9],Heel[9],Foot[9],Cap[9];
 FVector Toe,Shoulder,Back;
 double HeightM;
};
auto StrataAt=[&](const FPassFrame& Section,double Datum,FStrataProfile& Rock){
 const FVector2D Here=ToGrid(Section.CenterCm);
 // The broad fold and narrow veins belong to the terrain, not the road.
 const double Chain=Here.X*.61-Here.Y*.79;
 const double Dip=Here.X*.83+Here.Y*.55;
 const double BankRise=Ground(ToGrid(Section.At(26.*S,0)))-Datum;
 const double Facet=cos(.32*Dip+.35*Chain)*.31+cos(.79*Chain)*.18;
 const double Swell=.77+.21*sin(Chain*.084)+.13*sin(.21*Dip-.05*Chain);
 const double Setback=6.48+.54*cos(.12*Chain)+.24*sin(.58*Dip)+Facet;
 const double High=FMath::Clamp(.86*(BankRise-.4),.4,23.)*Swell;
 Rock.HeightM=High;
 Rock.Toe=Section.At(Setback*S,-1.8);
 const double Layers[]={.105,.254,.325,.442,.604,.653,.741,.918,1.};
 for(int J=0;J<9;J++){
  const double T0=Layers[J];
  const double Chisel=.32*sin(Chain*.6+J*2.3)+.16*cos(.95*Dip-J);
  const double Flute=.48*sin(.31*Chain+.8*J)+.34*sin(.43*Dip+.37*J);
  const double FaceDist=FMath::Max(5.38,Setback+Flute+Chisel+T0*(1.4+Swell*3.5));
  const double Elev=T0*High+.014*High*sin(.27*Dip+J*.75);
  const double Gap=FMath::Min(.155,High*.012);
  const double Lip=.15+.24*(.5+.5*cos(.48*Chain+J))+.17*T0;
  const double Fracture=FMath::Max(5.19,FaceDist-.19-Chisel*.44);
  Rock.Foot[J]=Section.At(S*FaceDist,Elev-1.65*Gap);
  Rock.Nose[J]=Section.At(S*Fracture,Elev-Gap);
  Rock.Cap[J]=Section.At(S*(Fracture+.13),Elev-.37*Gap);
  Rock.Heel[J]=Section.At(S*(FaceDist+Lip),Elev);
 }
 Rock.Shoulder=Section.At(S*14.,High*.89-.3);
 Rock.Back=Section.At(S*19.,-2.);
};
FStrataProfile R0,R1;
StrataAt(From,GroundHere,R0);
StrataAt(To,GroundNext,R1);
constexpr uint32 Sandstone[]={0x92745b,0xc19f7b,0x876057,0xad8060,0xe2c59e,0x8a6856,0xc09a79,0xd8bd9e,0x966a49};
for(int J=0;J<9;J++){
 const FVector& Foot0=J==0?R0.Toe:R0.Heel[J-1];
 const FVector& Foot1=J==0?R1.Toe:R1.Heel[J-1];
 const uint32 Hue=Sandstone[J];
 // The bevel catches the setting sun. A thin darker seam remains below it.
 Quad(Foot0,Foot1,R1.Foot[J],R0.Foot[J],Hue,.74,1.39);
 Quad(R0.Foot[J],R1.Foot[J],R1.Nose[J],R0.Nose[J],0x6f5546,.65,1.25);
 Quad(R0.Nose[J],R1.Nose[J],R1.Cap[J],R0.Cap[J],Hue,.86,1.29);
 Quad(R0.Cap[J],R1.Cap[J],R1.Heel[J],R0.Heel[J],Hue,1.14,.67);
}
Quad(R0.Heel[8],R1.Heel[8],R1.Shoulder,R0.Shoulder,0xb29c77);
Quad(R0.Shoulder,R1.Shoulder,R1.Back,R0.Back,0x8e7256);
// Taper the end caps into the hill. Skip internal cross-sections on connected beds.
auto SealBed=[&](const FStrataProfile& Ridge){
 for(int J=0;J<9;J++){
  const FVector BasePt=J?Ridge.Heel[J-1]:Ridge.Toe;
  Quad(BasePt,Ridge.Foot[J],Ridge.Nose[J],Ridge.Back,0x886951);
  Quad(Ridge.Nose[J],Ridge.Cap[J],Ridge.Heel[J],Ridge.Back,0x957859);
 }
 Quad(Ridge.Heel[8],Ridge.Shoulder,Ridge.Back,Ridge.Back,0x8a6e54);
};
if(I>-42){
 const auto LastFrame=FrameAt(I-2.);
 int PrevCover;
 const double PrevRise=Ground(ToGrid(LastFrame.At(26.*S,0)),&PrevCover)-Ground(ToGrid(LastFrame.CenterCm));
 if(PrevRise<=.65||PrevCover==4)SealBed(R0);
}
int FollowingCover;
const double NextRise=Ground(ToGrid(To.At(26.*S,0)),&FollowingCover)-GroundNext;
if(NextRise<=.65||FollowingCover==4)SealBed(R1);
// Sparse wind-pruned growth rooted directly in the recessed joints.
FRandomStream RidgeSeed(9121+I*239+S*749);
for(int J=2;J<9;J+=2){
 if(RidgeSeed.FRand()>.16f)continue;
 const FVector Ledge=FMath::Lerp(R0.Cap[J],R1.Cap[J],double(RidgeSeed.FRand()));
 const double Reach=.22+.45*RidgeSeed.FRand();
 SetSurface(3);
 for(int K=0;K<9;K++){
  const double Theta=K*2.4;
  const FVector Spray=(Roadward*cos(Theta)-Inland*(.51+.34*sin(Theta)))*Reach;
  const FVector Fringe=Roadward*(.23*Reach);
  const FVector HighPt=Ledge+Spray+Lift*Reach*(.29+RidgeSeed.FRand());
  Quad(Ledge-Fringe*.4,Ledge+Fringe*.4,HighPt+Fringe,HighPt-Fringe,K%2?0x728040:0x545f33,.43,2.19);
 }
}
SetSurface(2);
