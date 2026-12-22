// Each 2 m section owns its fans. The festival is concentrated near starts,
// arches, breakaway points and the final sprint, with quiet stretches between.
const int CrowdLeft=FMath::FloorToInt(Length)-I;
const bool Festival=(I>=34&&I<114)||(CrowdLeft<88&&CrowdLeft>6);
const int CrowdZone=(I+S*19+416)%208;
const bool WatchPoint=(CrowdZone>=0&&CrowdZone<14)||(I%5000>=4956&&I%5000<=4990);
const bool CrowdStation=Close&&I>0&&CrowdLeft>5&&Length>240.&&I!=78&&I!=76&&
 I%48!=0&&I%20!=0&&(Festival||WatchPoint);
if(CrowdStation){
 FRandomStream Fans(19117+I*21+S*13);
 const double FanZ=Esplanade?.15:Urban&&!Rail?.14:-.045;
 const double Kerb=Esplanade?5.08:Urban&&!Rail?4.94:Rail?4.825:4.56;
 const bool Bunting=(Festival&&I%18==8)||(!Festival&&CrowdZone<=2);
 if(Bunting){
  // Curved feather standard with three bold panels and a rigid leading seam.
  SetSurface(0);
  const double PoleR=Kerb+.075;
  Front(PoleR,.035,.083,FanZ,3.37,0x273445);
  Panel(.058,PoleR-.022,PoleR+.022,FanZ,3.37,0x273445);
  SetSurface(20);
  auto Pennant=[&](int Row,int Column){
   const double A=double(Row)/10.,B=double(Column)/4.;
   const double Size=.46+.16*sin(A*PI)-.29*FMath::Square(A);
   return Local(.065+B*Size,PoleR+.08*A*B,1.03+2.34*A-.28*A*A*B);
  };
  for(int Row=0;Row<10;Row++)for(int Col=0;Col<4;Col++){
   const uint32 Dyes=Row==1||Row==7?0xfff4da:Row>=8||Col==0?0x083d3c:0xfd6024;
   Quad(Pennant(Row,Col),Pennant(Row,Col+1),Pennant(Row+1,Col+1),Pennant(Row+1,Col),Dyes);
   UV[UV.Num()-4].Y=UV[UV.Num()-1].Y=Col*.25;
   UV[UV.Num()-3].Y=UV[UV.Num()-2].Y=(Col+1)*.25;
  }
 }
 const int FansHere=Bunting?1:Fans.FRand()<(Festival?.55f:.31f)?2:1;
 for(int Person=0;Person<FansHere;Person++){
  const double MidX=Bunting?1.41:FansHere==1?.78+.45*Fans.FRand():.5+Person;
  const FVector GroundFoot=Local(MidX,Kerb,FanZ);
  const double Stature=.90+.18*Fans.FRand(),SizeX=.84+.32*Fans.FRand();
  const FVector FanAlong=FVector::CrossProduct(From.RightCm,Lift)*.01;
  const FVector FanTowards=From.RightCm*(-Y);
  const double Facing=.09+.45*Fans.FRand();
  const FVector ChestAxis=FanTowards*cos(Facing)-FanAlong*sin(Facing);
  const FVector ShoulderAxis=FanAlong*cos(Facing)+FanTowards*sin(Facing);
  auto Pose=[&](double A,double B,double H){
   return GroundFoot+ShoulderAxis*(SizeX*A)+ChestAxis*B+Lift*(Stature*H);
  };
  const uint32 Clothes[]={0xeb562a,0x038f88,0xffca32,0xbceae1,0x7f3aa5,0xff6d8b,0x184e77,0xffffff,0x14bedd,0x157950};
  const uint32 SkinSet[]={0xebad82,0xa36340,0x78452e,0xd88c58,0x613422};
  const uint32 ShortsSet[]={0x233142,0x4e647d,0xe2c398,0x3f3c4b};
  const uint32 HairSet[]={0x271b18,0x472412,0x1d1c23,0xc58441,0x626366};
  const uint32 Fabric=Clothes[Fans.RandRange(0,9)],SkinDye=SkinSet[Fans.RandRange(0,4)];
  const uint32 Denim=ShortsSet[Fans.RandRange(0,3)],HairDye=HairSet[Fans.RandRange(0,4)];
  const int PoseID=Fans.RandRange(0,5),WaveSide=Fans.FRand()<.5f?-1:1;
  const double FanSeed=2.*Fans.RandRange(0,27);
  const bool CapOn=Fans.FRand()<.38f,Jeans=Fans.FRand()<.35f;
  const uint32 CapDye=Fans.FRand()<.5f?0xfff5de:Fabric;
  // Tapered elliptical cross sections with a shared ring per end. Each
  // weight joins the next section at the same phase, including at the wrist.
  auto FanTube=[&](FVector A,FVector B,double RadiusA,double RadiusB,double DepthScale,uint32 PaintFan,double WeightA,double WeightB){
   const FVector ShaftFan=(B-A).GetSafeNormal();
   const FVector Pole=FMath::Abs(FVector::DotProduct(ShaftFan,ChestAxis))<92.?ChestAxis:Lift;
   const FVector AxisU=FVector::CrossProduct(ShaftFan,Pole).GetSafeNormal()*100.;
   const FVector AxisV=FVector::CrossProduct(ShaftFan,AxisU)*DepthScale;
   const int RootFan=V.Num();
   auto Dye=[&](uint32 Channel){
    const double H=double(Channel&255)/255.;
    return uint8(H*H*255.+.5);
   };
   const FColor ColourFan(Dye(PaintFan>>16),Dye(PaintFan>>8),Dye(PaintFan));
   for(int N=0;N<8;N++){
    const FVector SpokeFan=AxisU*Circle[N].X+AxisV*Circle[N].Y;
    V.Add(A+SpokeFan*RadiusA);V.Add(B+SpokeFan*RadiusB);
    C.Add(ColourFan);C.Add(ColourFan);
    UV.Add(FVector2D(19.,FanSeed+WeightA));UV.Add(FVector2D(19.,FanSeed+WeightB));
    const int F=RootFan+2*N,G=RootFan+2*((N+1)%8);
    T.Append({F,G,G+1,F,G+1,F+1,F,G+1,G,F,F+1,G+1});
    if(N>=1&&N<7){
     T.Append({RootFan,F,G,RootFan,G,F,RootFan+1,G+1,F+1,RootFan+1,F+1,G+1});
    }
   }
  };
  const double Chest=.065+Fans.FRand()*.035;
  for(int HandSide:{-1,1}){
   const double K=double(HandSide);
   const FVector Ankle=Pose(K*.153,.01,.07),FanKnee=Pose(K*.126,.052,.49),Seat=Pose(K*.086,0,.88);
   FanTube(Pose(K*.153,-.05,.061),Pose(K*.153,.145,.055),.062,.047,.86,0xf6f3e9,0,0);
   FanTube(Ankle,FanKnee,.038,.057,1.,Jeans?Denim:SkinDye,0,0);
   FanTube(FanKnee,Seat,.072,.099,1.,Denim,0,0);
   const FVector Sleeves=Pose(K*.189,Chest,1.395);
   const bool Cheer=PoseID==0||PoseID==1||((PoseID==2||PoseID==3)&&HandSide==WaveSide);
   const bool Phone=PoseID==4;
   const FVector JointFan=Cheer?Pose(K*.31,.155,1.62):Phone?Pose(K*.205,.288,1.239):Pose(K*.224,.13,1.10);
   const FVector WristFan=Cheer?Pose(K*(PoseID==1?.235:.355),.245,1.895):Phone?Pose(K*.07,.382,1.477):Pose(K*.176,.31,.985);
   const double LiftFan=Cheer?1.:.065;
   FanTube(Sleeves,FMath::Lerp(Sleeves,JointFan,.62),.077,.066,1.,Fabric,0,.155*LiftFan);
   FanTube(FMath::Lerp(Sleeves,JointFan,.55),JointFan,.047,.044,1.,SkinDye,.138*LiftFan,.25*LiftFan);
   FanTube(JointFan,WristFan,.045,.03,1.,SkinDye,.25*LiftFan,LiftFan);
   FanTube(WristFan,WristFan+(WristFan-JointFan)*.34,.05,.036,1.,SkinDye,LiftFan,LiftFan);
  }
  FanTube(Pose(0,0,.835),Pose(0,.025,1.03),.184,.162,.76,Denim,0,0);
  FanTube(Pose(0,.01,.955),Pose(0,.04,1.21),.179,.169,.71,Fabric,0,0);
  FanTube(Pose(0,.04,1.21),Pose(0,Chest,1.403),.169,.22,.64,Fabric,0,0);
  FanTube(Pose(0,Chest,1.403),Pose(0,Chest,1.464),.216,.08,.67,Fabric,0,0);
  FanTube(Pose(0,Chest,1.44),Pose(0,Chest+.035,1.57),.069,.056,1.,SkinDye,0,.08);
  FanTube(Pose(0,Chest+.072,1.511),Pose(0,Chest+.045,1.625),.063,.094,1.17,SkinDye,.08,.08);
  FanTube(Pose(0,Chest+.045,1.625),Pose(0,Chest+.036,1.708),.094,.087,1.14,SkinDye,.08,.08);
  FanTube(Pose(0,Chest+.04,1.679),Pose(0,Chest+.02,1.765),.108,.063,1.18,CapOn?CapDye:HairDye,.08,.08);
  if(CapOn)FanTube(Pose(0,Chest+.125,1.688),Pose(0,Chest+.125,1.703),.089,.088,1.04,CapDye,.08,.08);
  if(PoseID==4)FanTube(Pose(0,.392,1.49),Pose(0,.392,1.59),.073,.073,.22,0x18232f,.065,.065);
 }
 SetSurface(5);
}
