// Included in ACoastMode::Tick. One dynamic, collision-free mesh for the bunch.
// Reuse the index buffer when only pose, colour or rider identity changes.
if(Riders){
 if(GroundPaint&&Riders->GetMaterial(0)!=GroundPaint)Riders->SetMaterial(0,GroundPaint);
 struct FBunchMesh {
  TArray<FVector> Vert;
  TArray<FVector> Normals;
  TArray<FVector2D> Layers;
  TArray<FColor> Color;
  TArray<int32> Faces;
  FVector Base, Fwd, Right, Up;
  bool Close=false,Reindex=true;
  uint32 JerseyIndex=0;
  double Travel=0.,RoadLean=0.;
  bool Numbered=false;
  double Stature=177.,Mass=73.,Time=0.;
  int Finish=0;
  FVector GazePivot=FVector::ZeroVector;
  double Co=1.,Si=0.,LookCos=1.,LookSin=0.;
  FVector YawVector(const FVector& P)const{
   const double Forward=LookCos*P.X-LookSin*P.Z;
   return FVector(Co*Forward-Si*P.Y,Si*Forward+Co*P.Y,LookSin*P.X+LookCos*P.Z);
  }
  double Standing=0,Tuck=0,Pedalling=0;
  void Add(FVector Local,uint32 RGB,double Light,FVector Axis=FVector::ZeroVector){
   if(Si!=0.||LookSin!=0.){Local=GazePivot+YawVector(Local-GazePivot);Axis=YawVector(Axis);}
   Vert.Add(Base+Fwd*Local.X+Right*Local.Y+Up*Local.Z);
   const bool Smooth=!Axis.IsZero();
   Normals.Add(Smooth?(Fwd*Axis.X+Right*Axis.Y+Up*Axis.Z).GetSafeNormal():FVector::UpVector);
   Layers.Add(FVector2D(Smooth?9.:0.,double(Finish)));
   auto Channel=[&Light](uint32 Byte){
    double K=FMath::Min(1.,(Byte&255)*Light/255.);
    return uint8(255*K*K+.5);
   };
   Light=.75+.25*Light;
   Color.Add(FColor(Channel(RGB>>16),Channel(RGB>>8),Channel(RGB)));
  }
  void Join(int A,int B,int N){
   if(!Reindex)return;
   for(int I=0;I<N;I++){
    int J=(I+1)%N;
    Faces.Append({A+I,A+J,B+I,A+J,B+J,B+I,B+I,A+J,A+I,B+I,B+J,A+J});
   }
  }
  double Shade(FVector Normal)const{
   return .82+.26*Normal.Z-.16*Normal.Y-.09*Normal.X;
  }
  // Two axial rings with tapered radii, in bicycle coordinates (metres).
  void Rod(FVector A,FVector B,double R,double S,uint32 RGB){
   const FVector W=(B-A).GetSafeNormal();
   FVector U=FVector::CrossProduct(W,FMath::Abs(W.Y)<.94?FVector::RightVector:FVector::UpVector).GetSafeNormal();
   FVector V=FVector::CrossProduct(W,U);
   int N=Close?(R>.03?8:5):4;
   int K=Vert.Num();
   for(int End=0;End<2;End++)for(int J=0;J<N;J++){
    double Angle=2.*PI*J/N;
    FVector Norm=U*cos(Angle)+V*sin(Angle);
    Add((End?B:A)+Norm*(End?S:R),RGB,Shade(Norm),Norm);
   }
   Join(K,K+N,N);
  }
  void Oval(FVector P,FVector Size,uint32 RGB,double Pitch=0){
   int N=Close?10:5,M=Close?6:3;
   double C=cos(Pitch),S=sin(Pitch);
   for(int I=0;I<=M;I++){
    double Phi=PI*(double(I)/M-.5);
    int K=Vert.Num();
    for(int J=0;J<N;J++){
     double Angle=2.*PI*J/N;
     FVector Norm(cos(Phi)*cos(Angle),cos(Phi)*sin(Angle),sin(Phi));
     FVector Q=Size*Norm;
     const FVector G=Norm/Size;
     Add(P+FVector(C*Q.X-S*Q.Z,Q.Y,S*Q.X+C*Q.Z),RGB,Shade(Norm),FVector(C*G.X-S*G.Z,G.Y,S*G.X+C*G.Z));
    }
    if(I)Join(K-N,K,N);
   }
  }
  // The rings share vertices at each section. Project the same lateral
  // reference axis along the flexing limb to avoid torsion at the joints.
  int LimbStart=0;
  void Section(FVector Centre,FVector Tangent,double Radius,double Depth,uint32 Dye,int Surface,double Slope=0.){
   const int N=Close?12:6;
   const FVector W=Tangent.GetSafeNormal();
   const FVector U=FVector::VectorPlaneProject(FVector::RightVector,W).GetSafeNormal();
   const FVector V=FVector::CrossProduct(W,U);
   const int K=Vert.Num();
   Finish=Surface;
   for(int J=0;J<N;J++){
    const double A=J*2.*PI/N;
    const FVector Norm=(U*cos(A)*Depth+V*sin(A)*Radius).GetSafeNormal()-W*Slope;
    Add(Centre+U*(Radius*cos(A))+V*(Depth*sin(A)),Dye,Shade(Norm),Norm);
   }
   if(K>LimbStart)Join(K-N,K,N);
  }
  // Two-bone IK with a pole in rider space. Lengths include the wrist where
  // the hand sits on the hoods. Keep the crank and grip endpoints fixed.
  FVector SolveLimb(FVector Root,FVector Goal,FVector Pole,double A,double B){
   const FVector Axis=(Goal-Root).GetSafeNormal();
   const double D=FMath::Max(.001,(Goal-Root).Size());
   const double H=(D*D+A*A-B*B)/(2.*D);
   const FVector Bend=FVector::VectorPlaneProject(Pole,Axis).GetSafeNormal();
   return Root+Axis*H+Bend*sqrt(FMath::Max(0.,A*A-H*H));
  }
  // Skin a continuous sleeve around the hinge. Each cross section is bound
  // to both bones. Blend the radial frames independently of the centreline,
  // preserving volume on the extensor side and folding the inner crease.
  void Hinge(FVector Pivot,FVector In,FVector Out,double Width,double Depth,uint32 Skin){
   const FVector A=In.GetSafeNormal(),B=Out.GetSafeNormal();
   const FVector UA=FVector::VectorPlaneProject(FVector::RightVector,A).GetSafeNormal();
   const FVector UB=FVector::VectorPlaneProject(FVector::RightVector,B).GetSafeNormal();
   const FVector VA=FVector::CrossProduct(A,UA),VB=FVector::CrossProduct(B,UB);
   const int N=Close?12:6,Steps=Close?6:2;
   const double Span=Depth*1.55;
   Finish=4;
   for(int I=0;I<=Steps;I++){
    const int K=Vert.Num();
    const double T=double(I)/Steps,W=T*T*(3.-2.*T),Arc=4.*T*(1.-T);
    for(int J=0;J<N;J++){
     const double Angle=J*2.*PI/N;
     const FVector NA=UA*cos(Angle)+VA*sin(Angle),NB=UB*cos(Angle)+VB*sin(Angle);
     const FVector Nrm=(NA*(1.-W)+NB*W).GetSafeNormal();
     const FVector Offset=(UA*(1.-W)+UB*W)*(Width*cos(Angle))+(VA*(1.-W)+VB*W)*(Depth*sin(Angle));
     const double Inside=FMath::Clamp(.5*FVector::DotProduct(Nrm,B-A),0.,1.);
     const FVector Centre=Pivot+(A*(1.-W)+B*W)*(Span*(2.*T-1.));
     const double Bulge=1.+Arc*.055;
     const FVector Outer=Centre+Offset.GetSafeNormal()*(Bulge*FMath::Lerp(Offset.Size(),Depth,FMath::Square(sin(Angle))*Arc));
     // The flexor side converges to a crease, never a full-radius ball.
     const FVector P0=Pivot-A*Span+UA*(Width*cos(Angle))+VA*(Depth*sin(Angle));
     const FVector P1=Pivot+B*Span+UB*(Width*cos(Angle))+VB*(Depth*sin(Angle));
     const FVector Inner=P0*(1.-T)+P1*T-(B-A)*(.16*Span*Arc);
     const FVector SkinPoint=FMath::Lerp(Outer,Inner,FMath::Min(1.,Inside*1.7));
     Add(SkinPoint,Skin,Shade(Nrm),Nrm);
    }
    Join(K-N,K,N);
   }
  }
  // The open annulus leaves the spider and chain stays visible.
  void Annulus(FVector Hub,double Radius,double Inside,uint32 Dye){
   constexpr int N=32;
   int K=Vert.Num();
   for(int Band=0;Band<2;Band++)for(int J=0;J<N;J++){
    double A=J*2.*PI/N,R=Band?Radius:Inside;
    Add(Hub+FVector(R*cos(A),0,R*sin(A)),Dye,1.,FVector::RightVector);
   }
   Join(K,K+N,N);
  }
  // Dished rim, tyre and tan sidewalls. Thin spokes are ribbons in the
  // wheel plane, staggered at the flanges to read from a trailing camera.
  void Wheel(FVector Hub,double Roll){
   const int N=Close?56:20;
   int First=Vert.Num();
   auto Band=[&](double Radius,double Lateral,uint32 Tone){
    const int K=Vert.Num();
    for(int J=0;J<N;J++){
     double Angle=2.*PI*J/N;
     Add(Hub+FVector(Radius*cos(Angle),Lateral,Radius*sin(Angle)),Tone,1.);
    }
    if(K!=First)Join(K-N,K,N);
   };
   Band(.258,-.004,0x394655);
   if(Close){
    Band(.266,-.009,0x263644);
    Band(.277,-.012,0x485462);
    Band(.279,-.0124,0x28323e);
   }
   Band(.305,-.014,0x182331);
   if(Close){
    Band(.313,-.015,0x735746);
    Band(.325,-.014,0xbf9364);
   }
   Band(.338,-.007,0x242428);
   Band(.338,.007,0x242428);
   if(Close){
    Band(.325,.014,0xbf9364);
    Band(.313,.015,0x735746);
   }
   Band(.305,.014,0x182331);
   if(Close){
    Band(.279,.0124,0x28323e);
    Band(.277,.012,0x485462);
    Band(.266,.009,0x263644);
   }
   Band(.258,.004,0x394655);
   Join(Vert.Num()-N,First,N);
   if(Close){
    Rod(Hub-FVector(0,.059,0),Hub+FVector(0,.059,0),.018,.018,0x313b43);
    // At road speed a spoke crosses several pixels in one exposure.
    // Reduce subpixel contrast while retaining the full spin kinematics.
    // At a half-frame exposure, the spoke sweeps a full spoke pitch
    // at ~14 m/s. Taper the projected ribbon as its duty cycle falls.
    const double Sweep=FMath::Abs(Travel)*18./(.338*120.*2.*PI);
    const double Blur=1.-exp(-6.*Sweep*Sweep);
    const uint32 ShadeByte=uint32(55.+46.*Blur);
    const uint32 SpokeTone=ShadeByte*0x010101u+0x000506;
    Finish=6;
    for(int J=0;J<18;J++){
     double Angle=2.*PI*J/18-Roll;
     const FVector Rim=Hub+FVector(.260*cos(Angle),0,.260*sin(Angle));
     const FVector Flange=Hub+FVector(.016*cos(Angle+.85),J%2?.031:-.031,.016*sin(Angle+.85));
     const FVector Width=FVector(-.00105*sin(Angle),.00031,.00105*cos(Angle))*(1.-.965*Blur);
     const int K=Vert.Num();
     Add(Flange-Width,SpokeTone,1.,FVector::RightVector);Add(Flange+Width,SpokeTone,1.,FVector::RightVector);
     Add(Rim-Width,SpokeTone,1.,FVector::RightVector);Add(Rim+Width,SpokeTone,1.,FVector::RightVector);
     if(Reindex)Faces.Append({K,K+1,K+2,K+1,K+3,K+2,K+2,K+1,K,K+2,K+3,K+1});
    }
    // Brake rotor beside the hub.
    Finish=5;
    for(int Lug=0;Lug<6;Lug++){
     const double A=Lug*PI/3.-Roll;
     Rod(Hub+FVector(.02*cos(A),-.035,.02*sin(A)),Hub+FVector(.064*cos(A+.29),-.035,.064*sin(A+.29)),.005,.003,0x9aa3a8);
    }
    Annulus(Hub-FVector(0,.035,0),.077,.061,0x828c97);
    Annulus(Hub-FVector(0,.0352,0),.077,.074,0xbec2c5);
    Finish=0;
   }
  }
  void Draw(int Slot,double Phase,double Roll){
   using V3=FVector;
   const uint32 Kits[]={0xff642a,0xfac846,0xe03e7f,0x26c9be,0x9854dd,0x84cf42,0x4087fb,0xfe905a,0xf9ead4,0x66e5b9,0xafd1f8};
   const uint32 Personal[]={0xff642a,0x009bdf,0x94da30,0xb13392,0xffdd04,0xf7f7ef};
   const uint32 SkinTones[]={0xce8658,0x995437,0xf1b28a,0xb06c49};
   const uint32 Skin=SkinTones[Slot%4], Jersey=Slot?Kits[Slot]:Personal[JerseyIndex], Bib=0x222943, White=0xfff6df;
   const uint32 Paint=Jersey, Carbon=0x1b2233;
   // Clamp visual fit to a practical road-bike size range. Rider telemetry is unaffected.
   // Stable roster morphology, independent of the instantaneous race order.
   // Stature, build, shoulder taper, spine flex and lateral pedal amplitude.
   struct FRiderBuild { double Scale,MassScale,Taper,Flex,Rock; };
   static constexpr FRiderBuild Fits[]={
    {1.,1.,1.,0.,1.},{1.056,1.08,1.065,-.03,1.09},
    {.929,.875,.93,.022,.87},{1.018,.902,1.03,-.045,.95},
    {.967,1.088,.97,.026,1.16},{1.067,.96,1.035,-.02,.88},
    {.951,.934,.92,.016,1.06},{1.022,1.132,1.06,-.012,1.15},
    {.94,.948,.96,.04,.94},{1.002,1.01,1.005,-.02,1.07},
    {1.05,.904,.953,.025,.89}
   };
   const FRiderBuild& Fit=Fits[Slot];
   const double Tall=Slot?Fit.Scale:FMath::Clamp(Stature/177.,.91,1.09);
   const double Width=Slot?Fit.MassScale:FMath::Clamp(sqrt(Mass/73.)/Tall,.83,1.22);
   const double SeatRise=(Tall-1.)*.69;
   const double Breath=sin(Time*(1.41+.15*(Slot%4))+Slot*2.3)*(.004+.006*Standing+.002*Pedalling);
   const uint32 Accent=Slot%3==1?0x183547:White;
   const uint32 TrimTone=Slot%2?0x102236:0xfde7b1;
   const V3 Back(-.48,0,.34),Front(.55,0,.34),Crank(-.055,0,.282);
   const V3 Seat(-.208,0,.954+SeatRise),Top(-.17,0,.743),Stem(.40,0,.812);
   Wheel(Back,Roll);Wheel(Front,Roll);
   for(double Side:{-1.,1.}){
    V3 RearAxle=Back+V3(0,.063*Side,0),ForkTip=Front+V3(0,.052*Side,0);
    Rod(RearAxle,Top+V3(-.001,.017*Side,0),.009,.012,Paint);
    Rod(RearAxle,Crank+V3(0,.035*Side,0),.011,.016,Carbon);
    Rod(Stem+V3(0,.021*Side,0),ForkTip,.018,.010,Paint);
   }
   // Teardrop down tube, narrow trailing edge and a split colourway.
   if(Close){
    const V3 Tube=Stem-Crank,SideAxis(0,1,0);
    const V3 Blade=V3(-Tube.Z,0,Tube.X).GetSafeNormal();
    const int TubeStart=Vert.Num();
    auto AeroSlice=[&](double T,double Radius,uint32 Tint){
     const int K=Vert.Num();
     for(int J=0;J<12;J++){
      const double A=PI*J/6.;
      const V3 N=(Blade*cos(A)+SideAxis*(1.55*sin(A))).GetSafeNormal();
      Add(Crank+Tube*T+Blade*(Radius*cos(A))+SideAxis*(Radius*.63*sin(A)*(1.+.22*cos(A))),Tint,Shade(N),N);
     }
     if(K>TubeStart)Join(K-12,K,12);
    };
    AeroSlice(0.,.038,Carbon);AeroSlice(.15,.046,Carbon);
    AeroSlice(.18,.046,Paint);AeroSlice(.65,.038,Paint);
    AeroSlice(.66,.038,TrimTone);AeroSlice(.69,.038,TrimTone);
    AeroSlice(.7,.038,Paint);AeroSlice(1.,.033,Paint);
    for(double Sign:{-1.,1.}){
     for(int Stripe=0;Stripe<3;Stripe++){
      const V3 Mark=Crank+Tube*(.39+Stripe*.048)+SideAxis*(.026*Sign);
      Rod(Mark-Blade*.021,Mark+Blade*.021+Tube*.019,.0045,.0045,Accent);
     }
    }
   }else Rod(Crank,Stem,.032,.024,Paint);
   Rod(Crank,Top,.026,.024,Paint);
   Rod(Top,Seat,.017,.013,Carbon);Rod(Top,Stem,.018,.022,Paint);
   Rod(Stem,Stem+V3(.014,0,-.10),.027,.028,Paint);
   Rod(Stem,V3(.55,0,.859),.02,.015,Carbon);
   Rod(V3(.55,-.206,.859),V3(.55,.206,.859),.014,.014,Carbon);
   Oval(Seat-V3(.044,0,0),V3(.094,.077,.025),Carbon);
   Oval(Seat+V3(.046,0,-.004),V3(.094,.032,.019),Carbon);
   if(Close)for(double Sign:{-1.,1.}){
    Rod(Seat+V3(-.099,.032*Sign,-.014),Seat+V3(0,.015*Sign,-.044),.005,.005,0x6a727b);
    Rod(Seat+V3(0,.015*Sign,-.044),Seat+V3(.086,.015*Sign,-.013),.005,.005,0x6a727b);
   }
   if(Close){
    Rod(V3(-.064,0,.431),V3(-.09,0,.60),.034,.033,White);
    Rod(V3(-.09,0,.60),V3(-.092,0,.63),.033,.021,Jersey);
    Rod(V3(-.092,0,.627),V3(-.095,0,.648),.021,.018,Carbon);
    Rod(V3(-.095,0,.648),V3(-.096,0,.658),.009,.009,Accent);
    Rod(V3(-.075,0,.496),V3(-.078,0,.514),.035,.035,Jersey);
    for(double Sign:{-1.,1.}){
     Rod(V3(-.105,.019*Sign,.441),V3(-.077,.036*Sign,.521),.005,.005,Carbon);
     Rod(V3(-.077,.036*Sign,.521),V3(-.050,.012*Sign,.549),.005,.005,Carbon);
    }
    Finish=5;
    // Highlights travel with the upper chain from the cassette to the crank.
    for(int Link=0;Link<10;Link++){
     double U=(double(Link)+FMath::Frac(Phase*8./PI))*.1;
     auto Chain=[&](double F){return FMath::Lerp(Back+V3(0,.058,.032),Crank+V3(0,.058,.09),F);};
     Rod(Chain(U),Chain(U+.038),.0046,.0046,0xd1d7db);
    }
    for(int Bolt=0;Bolt<5;Bolt++){
     double A=Phase+2.*PI*Bolt/5.;
     Rod(Crank+V3(.05*cos(A),.064,-.05*sin(A)),Crank+V3(.05*cos(A),.069,-.05*sin(A)),.008,.007,0xb2bec5);
    }
    const V3 Chainring=Crank+V3(0,.058,0);
    Annulus(Chainring,.092,.072,0x333b47);
    Annulus(Chainring+V3(0,.002,0),.092,.087,0xb8b9c2);
    Annulus(Chainring-V3(0,.008,0),.068,.057,0x444954);
    for(int Web=0;Web<5;Web++){
     const double A=Phase+2.*PI*Web/5.;
     Rod(Chainring,Chainring+V3(.079*cos(A),0,-.079*sin(A)),.016,.009,0x30323b);
    }
    Rod(Back+V3(0,.058,.032),Chainring+V3(0,0,.09),.0035,.0035,0x9da8b1);
    for(int Cog=0;Cog<7;Cog++){
     const double R=.055-.0046*Cog;
     Annulus(Back+V3(0,.032+Cog*.0043,0),R,R-.006,0x8d929c);
    }
    Finish=0;
    Oval(V3(-.221,0,.868+SeatRise),V3(.012,.024,.017),0xff3222);
    Rod(Back+V3(0,.026,0),Back+V3(0,.06,0),.055,.027,0x879099);
    const V3 Jockey=Back+V3(.034,.059,-.089);
    Rod(Back+V3(0,.065,0),Jockey,.016,.012,Carbon);
    const V3 Pulley=Jockey+V3(-.032,0,-.051);
    Rod(Jockey,Pulley,.008,.007,Carbon);
    for(V3 Centre:{Jockey,Pulley}){
     Annulus(Centre,.019,.008,0x333843);
     Rod(Centre-V3(0,.006,0),Centre+V3(0,.009,0),.006,.006,0x9b9ba2);
    }
    Rod(Back+V3(-.031,.058,0),Jockey+V3(-.017,0,0),.003,.003,0x9299a0);
    Rod(Pulley-V3(0,0,.018),Chainring-V3(0,0,.09),.003,.003,0x9299a0);
    Rod(Crank+V3(0,-.05,0),Crank+V3(0,.05,0),.029,.029,Carbon);
   }
   // Pedalling style is blended over time. The hip moves forward as the
   // rider rises, leaving enough reach through the bottom of the stroke.
   const double Sway=(.011+.046*Standing)*sin(Phase)*Pedalling*Fit.Rock;
   const double Bob=(.005+.018*Standing)*cos(2*Phase)*Pedalling;
   const V3 Pelvis(-.191+.128*Standing,Sway,1.023+SeatRise+.055*Standing+Bob);
   const double Pitch=.61-.33*Tuck-.20*Standing+Breath*.46+.012*Pedalling*sin(Phase+Slot)+Fit.Flex;
   // Tangent, lateral, dorsal in bind space. The spine rotates at the pelvis,
   // lumbar and thoracic joints. Child pivots are evaluated in parent space.
   struct FSpineLink {
    V3 Pivot,XAxis,YAxis,ZAxis;
    double RestX;
    V3 Map(const V3& Rest)const{
     return Pivot+XAxis*(Rest.X-RestX)+YAxis*Rest.Y+ZAxis*Rest.Z;
    }
    FSpineLink Child(double Distance,double Bend,double Twist,double BankAngle)const{
     const V3 A=XAxis*cos(Bend)+ZAxis*sin(Bend);
     const V3 C=ZAxis*cos(Bend)-XAxis*sin(Bend);
     const V3 U=A*cos(Twist)+YAxis*sin(Twist);
     const V3 V=YAxis*cos(Twist)-A*sin(Twist);
     return {Pivot+XAxis*Distance,U,V*cos(BankAngle)+C*sin(BankAngle),
             C*cos(BankAngle)-V*sin(BankAngle),RestX+Distance};
    }
   };
   const double OffsetYaw=-3.15*Sway;
   const double Torsion=Pedalling*(.041+.077*Standing)*sin(Phase-.6);
   const double BankTrim=FMath::Clamp(-RoadLean*.23,-.08,.08);
   const FSpineLink RootBone{Pelvis,V3::ForwardVector,V3::RightVector,V3::UpVector,0.};
   const FSpineLink Sacrum=RootBone.Child(0.,Pitch+.135,OffsetYaw,0.);
   const FSpineLink Lumbar=Sacrum.Child(.169*Tall,-.11+.3*Breath,Torsion*.32,BankTrim*.46);
   const FSpineLink Thorax=Lumbar.Child(.164*Tall,-.175-.6*Breath,Torsion*.68,BankTrim*.54+Torsion*.47);
   const V3 Dorsal=Thorax.ZAxis;
   const V3 Shoulder=Thorax.Map(V3(.513*Tall,0,.003+.513*Breath));
   // Rest-pose half cage. All measurements are in millimetres in the rider
   // frame. Each rail runs from the spine, over the scapula, across the ribs
   // to the central zip. Mirror the opposite side before skinning it.
   struct FKitRail {
    int X,ChestWeight,Inflate;
    uint32 Fabric;
    int Pairs[18];
   };
   const FKitRail KitCage[]={
    {-104,0,0,Bib,{0,5, 2,4, 3,3, 4,2, 5,0, 4,-2, 3,-3, 2,-4, 0,-5}},
    {-75,0,0,Bib,{0,80, 44,94, 87,77, 109,46, 115,9, 109,-24, 80,-55, 39,-73, 0,-81}},
    {-14,0,0,Bib,{0,125, 60,138, 108,112, 144,66, 155,17, 140,-38, 103,-81, 50,-104, 0,-111}},
    {77,4,0,Bib,{0,139, 56,142, 108,117, 142,72, 152,19, 142,-33, 103,-79, 57,-101, 0,-110}},
    {132,9,1,Bib,{0,135, 58,131, 106,106, 133,68, 143,19, 133,-34, 102,-76, 56,-95, 0,-101}},
    {135,10,1,Jersey,{0,138, 58,134, 108,109, 135,70, 145,19, 135,-34, 104,-78, 57,-98, 0,-104}},
    {144,11,1,Accent,{0,139, 58,135, 109,110, 136,71, 146,20, 136,-34, 105,-78, 57,-98, 0,-104}},
    {149,12,1,Jersey,{0,139, 58,135, 109,110, 136,71, 146,20, 136,-34, 105,-78, 57,-98, 0,-104}},
    {180,15,2,Jersey,{0,140, 57,134, 102,110, 131,69, 139,18, 132,-31, 102,-71, 57,-94, 0,-103}},
    {195,17,2,Jersey,{0,144, 58,136, 105,115, 134,71, 142,17, 134,-34, 103,-73, 57,-96, 0,-105}},
    {206,19,2,Jersey,{0,142, 58,135, 103,113, 131,70, 139,19, 131,-31, 102,-71, 56,-93, 0,-102}},
    {236,24,3,Jersey,{0,144, 60,137, 106,114, 132,71, 141,18, 130,-35, 101,-75, 55,-97, 0,-108}},
    {288,38,5,Jersey,{0,145, 60,140, 110,116, 136,72, 147,21, 134,-36, 103,-76, 56,-98, 0,-108}},
    {296,40,5,Accent,{0,145, 60,140, 110,116, 137,72, 149,21, 136,-36, 104,-77, 56,-99, 0,-108}},
    {302,42,5,Accent,{0,146, 60,141, 110,117, 138,72, 150,21, 138,-36, 105,-77, 56,-99, 0,-108}},
    {307,43,5,Jersey,{0,146, 60,141, 110,117, 139,72, 151,21, 139,-36, 106,-77, 56,-99, 0,-108}},
    {358,60,7,Jersey,{0,149, 66,148, 117,127, 151,83, 165,22, 151,-38, 112,-84, 58,-103, 0,-107}},
    {392,73,8,Jersey,{0,149, 70,154, 126,134, 160,87, 174,22, 157,-45, 118,-91, 63,-111, 0,-105}},
    {415,81,8,Jersey,{0,147, 67,155, 132,140, 166,87, 180,21, 162,-46, 125,-95, 68,-119, 0,-101}},
    {454,93,7,Jersey,{0,133, 65,145, 135,130, 173,86, 188,15, 171,-50, 125,-107, 64,-127, 0,-110}},
    {488,98,5,Jersey,{0,118, 62,124, 131,115, 173,78, 192,14, 174,-55, 124,-99, 60,-116, 0,-107}},
    {516,100,3,Jersey,{0,99, 63,101, 130,96, 170,64, 187,8, 166,-50, 113,-89, 57,-99, 0,-96}},
    {545,100,1,Jersey,{0,86, 55,87, 108,80, 148,53, 168,5, 146,-42, 103,-73, 51,-86, 0,-84}},
    {562,100,0,Accent,{0,76, 46,76, 93,66, 119,47, 134,5, 116,-40, 87,-63, 44,-74, 0,-78}},
    {580,100,0,Jersey,{0,61, 39,56, 72,43, 94,25, 101,1, 92,-25, 74,-45, 39,-56, 0,-61}},
    {595,100,0,Bib,{0,9, 3,8, 6,6, 8,3, 9,0, 8,-3, 6,-6, 3,-8, 0,-9}}
   };
   // Spine and shoulder bone transforms share a root at the pelvis. Skin
   // fabric and attached items with the same shoulder rotation and breathing.
   const double Inhale=Breath/.012;
   auto Dress=[&](double X,double Y0,double Z0,double Weight,double Puff){
    const double Lateral=Y0*Width*(1.+(Fit.Taper-1.)*Weight)*(1.+Puff*Inhale*.0036);
    const double Deep=Z0*(.45+.55*Width)*(1.+Puff*Inhale*.007)+Breath*X;
    const V3 Rest(X*Tall,Lateral,Deep);
    // Quadratic skin weights are nonnegative and add to one. Each Map
    // subtracts the link's bind pivot before applying the current pose.
    const double Lower=1.-Weight;
    return Sacrum.Map(Rest)*(Lower*Lower)+Lumbar.Map(Rest)*(2.*Weight*Lower)+
           Thorax.Map(Rest)*(Weight*Weight);
   };
   Finish=1;
   constexpr int RailCount=sizeof(KitCage)/sizeof(KitCage[0]);
   const int Latitudes=Close?32:16;
   V3 SkinGrid[RailCount][32];
   for(int Row=0;Row<RailCount;Row++){
    const FKitRail& Rail=KitCage[Row];
    auto Node=[&](int K){
     K=(K+16)%16;
     const int Q=K>8?16-K:K;
     return V3(0.,Rail.Pairs[Q*2]*(K>8?-1.:1.),Rail.Pairs[Q*2+1]);
    };
    for(int J=0;J<Latitudes;J++){
     const int K=Close?J/2:J;
     const V3 Rest=Close&&(J%2)?((Node(K)+Node(K+1))*9.-Node(K-1)-Node(K+2))/16.:Node(K);
     SkinGrid[Row][J]=Dress(Rail.X*.001,Rest.Y*.001,Rest.Z*.001,Rail.ChestWeight*.01,Rail.Inflate);
    }
   }
   for(int Row=0;Row<RailCount;Row++){
    const int K=Vert.Num();
    for(int J=0;J<Latitudes;J++){
     const V3 T=SkinGrid[Row][(J+1)%Latitudes]-SkinGrid[Row][(J+Latitudes-1)%Latitudes];
     const V3 S0=SkinGrid[Row+1<RailCount?Row+1:Row][J]-SkinGrid[Row?Row-1:0][J];
     const V3 N=V3::CrossProduct(S0,T).GetSafeNormal();
     uint32 Dye=KitCage[Row].Fabric;
     const int Arc=FMath::Min(J,Latitudes-J)*(Close?1:2);
     if(Dye==Jersey){
      if(Arc==7)Dye=TrimTone;
      if(Arc==8||Arc==9)Dye=Bib;
      if(Arc==16)Dye=Accent;
      if(Slot%4==1&&Row>=14&&Row<=18&&(Arc==4||Arc==5))Dye=Accent;
      if(Slot%4==2&&Row>=16&&Row<=19)Dye=Row==17?Jersey:White;
      if(Slot%4==3&&Row>=17&&Arc>4&&Arc<12)Dye=Bib;
     }
     Add(SkinGrid[Row][J],Dye,Shade(N),N);
    }
    if(Row)Join(K-Latitudes,K,Latitudes);
   }
   if(Close){
    // Attach pocket panels and reflective seams directly to the skin.
    auto BackPanel=[&](int Row,int Column,double Lift){
     return SkinGrid[Row][(Column+32)%32]+Dorsal*Lift;
    };
    for(int Pocket=-1;Pocket<=1;Pocket++){
     const int Col=Pocket*3;
     const int Bottom=Vert.Num();
     for(int Row=7;Row<=12;Row++){
      for(int J=0;J<4;J++){
       const double Lift=.006+(J==0||J==3?0.:.009)*(Row==7?0.:1.);
       const V3 P=FMath::Lerp(BackPanel(Row,Col+J-2,Lift),BackPanel(Row,Col+J-1,Lift),.5);
       Add(P,J==3?TrimTone:Jersey,.96,Dorsal);
       if(Reindex&&Row>7&&J){
        const int B=Bottom+(Row-7)*4+J;
        Faces.Append({B-5,B-1,B,B-5,B,B-4,B,B-1,B-5,B-4,B,B-5});
       }
      }
     }
    }
    if(Numbered){
     // A flexible race number across the pockets. Tessellate all cells for
     // every number so roster substitutions only update vertex colours.
     static constexpr uint8 Font[10][5]={
      {7,5,5,5,7},{2,6,2,2,7},{7,1,7,4,7},{7,1,7,1,7},{5,5,7,1,1},
      {7,4,7,1,7},{7,4,7,5,7},{7,1,1,1,1},{7,5,7,5,7},{7,5,7,1,7}};
     const int RaceID=21+Slot;
     V3 Paper[8][10];
     for(int R=0;R<=7;R++)for(int J=0;J<=9;J++){
      const double Lateral=.61*(J-4.5);
      const int Col=FMath::FloorToInt(Lateral);
      auto OnRail=[&](int Row){
       return FMath::Lerp(BackPanel(Row,Col,.024),BackPanel(Row,Col+1,.024),Lateral-Col);
      };
      const double Axial=.154+.127*(1.-double(R)/7.);
      int Q=7;
      while(Q<11&&KitCage[Q+1].X<Axial*1000.)Q++;
      Paper[R][J]=FMath::Lerp(OnRail(Q),OnRail(Q+1),(Axial*1000.-KitCage[Q].X)/(KitCage[Q+1].X-KitCage[Q].X));
     }
     for(int R=0;R<7;R++)for(int J=0;J<9;J++){
      const int Digit=J<4?RaceID/10:RaceID%10;
      const bool Ink=R>0&&R<6&&J%4&&(Font[Digit][R-1]&(8>>(J%4)));
      const uint32 Tone=Ink?0x0b1824:R==0?0xff7822:0xfff9e8;
      const int B=Vert.Num();
      for(int Corner=0;Corner<4;Corner++)Add(Paper[R+Corner/2][J+Corner%2],Tone,1.,Dorsal);
      if(Reindex)Faces.Append({B,B+1,B+2,B+1,B+3,B+2,B+2,B+1,B,B+2,B+3,B+1});
     }
    }
    for(int S0:{-1,1}){
     Rod(BackPanel(20,0,.009),BackPanel(17,S0*2,.009),.011,.012,Accent);
     Rod(BackPanel(17,S0,.011),BackPanel(16,S0*2,.01),.007,.006,White);
     Rod(BackPanel(20,S0*3,.005),BackPanel(19,S0*5,.008),.005,.004,White);
    }
   }
   Finish=4;
   const double Nod=.004*Pedalling*sin(2.*Phase-.86)+.35*Breath;
   const V3 Head=Shoulder+V3(.135-.018*Standing+Nod,-.24*Sway+.023*RoadLean,.154-.03*Tuck-Nod);
   const V3 Nape=Head+V3(-.037,0,-.035);
   Rod(Shoulder,Nape,.081,.061,Skin);
   if(Close){
    Rod(Shoulder,Shoulder+(Nape-Shoulder)*.42,.096,.085,Jersey);
    Rod(Shoulder+(Nape-Shoulder)*.42,Shoulder+(Nape-Shoulder)*.478,.085,.082,Accent);
   }
   // A brief shoulder check every few seconds, with a smooth return.
   const double Check=FMath::Max(0.,sin(Time*.48+Slot*2.39));
   const double Glance=RoadLean*.48+(Slot%2?-.72:.72)*pow(Check,16.)*(1.-Tuck)*Pedalling*(1.-FMath::Clamp(FMath::Abs(RoadLean)*4.,0.,1.));
   GazePivot=Head;Co=cos(Glance);Si=sin(Glance);
   // Tiny pitch shift under effort, with a downward glance toward the stem.
   const double Look=-.055-.06*Tuck+.022*sin(Time*1.91+Slot)
      -.145*pow(FMath::Max(0.,sin(Time*.37+Slot*1.93)),28.);
   LookCos=cos(Look);LookSin=sin(Look);
   // Seven landmarks across the near-side half face. The first three columns
   // model the nose bridge, nostril wing and mouth. The remaining ones carry
   // cheekbone, masseter, mastoid and occiput. Mirror across the sagittal plane.
   struct FHeadRow { int Height; int XY[14]; };
   static constexpr FHeadRow Cranium[]={
    {-101,{65,0, 64,3, 62,6, 59,9, 53,10, 46,7, 39,0}},
    {-97,{77,0, 76,6, 74,12, 69,20, 55,26, 34,19, 21,0}},
    {-88,{84,0, 83,9, 79,17, 69,28, 41,39, 12,35, -12,0}},
    {-79,{84,0, 83,10, 78,19, 65,34, 35,48, -8,49, -40,0}},
    {-68,{81,0, 80,10, 76,20, 62,35, 29,51, -22,56, -63,0}},
    {-62,{87,0, 86,10, 80,18, 62,35, 29,54, -25,57, -71,0}},
    {-58,{91,0, 90,10, 81,19, 65,35, 29,55, -28,58, -75,0}},
    {-56,{88,0, 87,11, 82,19, 66,35, 29,56, -30,59, -78,0}},
    {-53,{92,0, 90,10, 82,20, 67,36, 29,57, -32,59, -81,0}},
    {-48,{90,0, 89,10, 84,21, 69,37, 30,59, -34,60, -84,0}},
    {-42,{95,0, 93,9, 85,20, 72,40, 29,62, -36,61, -88,0}},
    {-37,{109,0, 101,10, 87,20, 75,42, 29,65, -38,64, -91,0}},
    {-31,{114,0, 104,9, 90,21, 79,44, 31,68, -40,65, -94,0}},
    {-26,{111,0, 99,9, 89,21, 81,45, 33,70, -41,66, -96,0}},
    {-14,{104,0, 96,9, 87,22, 79,45, 35,72, -43,69, -98,0}},
    {0,{99,0, 95,10, 89,24, 76,45, 36,75, -44,71, -99,0}},
    {17,{96,0, 95,13, 92,25, 79,47, 37,78, -43,73, -97,0}},
    {62,{84,0, 83,12, 79,24, 67,46, 30,72, -41,65, -89,0}},
    {91,{58,0, 57,11, 53,22, 42,36, 22,52, -35,47, -68,0}}
   };
   constexpr int FaceRows=sizeof(Cranium)/sizeof(Cranium[0]);
   const int FaceN=Close?24:12;
   const uint32 Stubble=Slot%3==1?0x634239:Skin;
   const uint32 LipTones[]={0xaa6152,0x784433,0xb87367,0x8d5144};
   const double JawBreadth=1.+.075*sin(Slot*3.89);
   const double FaceLength=1.+.035*sin(Slot*2.34);
   const double OpenMouth=(.001+.002*Standing+.002*Pedalling)*(.54+.46*Inhale);
   V3 HeadGrid[FaceRows][24];
   for(int Row=0;Row<FaceRows;Row++){
    const FHeadRow& Slice=Cranium[Row];
    auto Control=[&](int K){
     K=(K+12)%12;
     const int Q=K>6?12-K:K;
     const double X=Slice.XY[2*Q]*.001;
     const double Y0=Slice.XY[2*Q+1]*.001*(K>6?-1.:1.);
     const double Jaw=Row<=6?FMath::Max(0.,X/.09):0.;
     return V3(X-Jaw*OpenMouth*.34,Y0*(Row<13?JawBreadth:1.),Slice.Height*.001*FaceLength-Jaw*OpenMouth);
    };
    for(int J=0;J<FaceN;J++){
     const int K=Close?J/2:J;
     HeadGrid[Row][J]=Close&&(J%2)?((Control(K)+Control(K+1))*9.-Control(K-1)-Control(K+2))/16.:Control(K);
    }
   }
   for(int Row=0;Row<FaceRows;Row++){
    const int K=Vert.Num();
    for(int J=0;J<FaceN;J++){
     const V3 Lateral=HeadGrid[Row][(J+1)%FaceN]-HeadGrid[Row][(J+FaceN-1)%FaceN];
     const V3 Vertical=HeadGrid[Row+1<FaceRows?Row+1:Row][J]-HeadGrid[Row?Row-1:0][J];
     const V3 N=V3::CrossProduct(Lateral,Vertical).GetSafeNormal();
     const int Arc=FMath::Min(J,FaceN-J)*(Close?1:2);
     const uint32 Dye=Row<5?Stubble:Row==7&&Arc<4?0x55292a:Row>=6&&Row<=8&&Arc<4?LipTones[Slot%4]:Skin;
     Add(Head+HeadGrid[Row][J],Dye,Shade(N),N);
    }
    if(Row)Join(K-FaceN,K,FaceN);
   }
   if(Close){
    for(double Sign:{-1.,1.}){
     Rod(Head+V3(.089,0,-.056),Head+V3(.085,.018*Sign,-.055),.0016,.001,0x68392e);
     Oval(Head+V3(.098,.012*Sign,-.037),V3(.009,.006,.006),Skin);
     Oval(Head+V3(.102,.015*Sign,-.04),V3(.004,.003,.002),0x693e32);
    }
   }
   Finish=3;
   const uint32 Lid=Slot%3==1?Jersey:Slot%3==2?Carbon:White;
   // Longitudinal vents share the curved shell, including during head turns.
   const int ShellSteps=Close?34:12;
   const int ShellRings=Close?19:7;
   for(int J=0;J<=ShellRings;J++){
    const int K=Vert.Num();
    const double A=PI*(double(J)/ShellRings-.5);
    for(int L=0;L<ShellSteps;L++){
     const double B=2.*PI*L/ShellSteps;
     const V3 U(cos(A)*cos(B),sin(A),cos(A)*sin(B));
     const bool Vent=Close&&J>=5&&J<=14&&(J%2==1)&&((L>=4&&L<=8)||(L>=11&&L<=15));
     const V3 Radius(.149+.014*(Slot%3==1),.109,.091+.004*(Slot%3==2));
     const V3 Q=U*Radius*(Vent?.96:1.),G=U/Radius;
     const double C0=cos(-.16),S0=sin(-.16);
     Add(Head+V3(-.018+C0*Q.X-S0*Q.Z,Q.Y,.061+S0*Q.X+C0*Q.Z),
         Vent||U.Z<-.25?Carbon:FMath::Abs(U.Y)>.71&&U.Z<.1?Jersey:Lid,Shade(U),V3(C0*G.X-S0*G.Z,G.Y,S0*G.X+C0*G.Z));
    }
    if(J)Join(K-ShellSteps,K,ShellSteps);
   }
   if(Close){
    Finish=0;
    Oval(Head+V3(-.078,0,.008),V3(.032,.074,.058),0x472f24);
    Finish=2;
    // Wraparound mirrored visor with a central nose relief.
    for(int Row=0;Row<4;Row++){
     const int K=Vert.Num();
     for(int J=-9;J<=9;J++){
      const double Q=J/9.,A=Q*1.22;
      const double Zlow=-.026+.02*pow(Q,4.)+.019*exp(-Q*Q*44.);
      const double H=Row==0?Zlow:Row==1?.008:Row==2?.025:.031;
      const V3 Lens(cos(A),sin(A),-.14);
      Add(Head+V3(.024+(.094+H*.15)*cos(A),.094*sin(A),H),Row==3?Accent:Row==2?(Slot%2?0xffbc58:0x66d6eb):Row==1?(Slot%2?0xb23d24:0x157696):0x142e53,1.,Lens);
      if(Row&&J>-9&&Reindex){
       const int B=K+J+9;
       Faces.Append({B-20,B-1,B,B-20,B,B-19,B,B-1,B-20,B-19,B,B-20});
      }
     }
    }
    for(double Side:{-1.,1.}){
     Rod(Head+V3(.1,Side*.06,.023),Head+V3(-.012,Side*.086,.022),.006,.005,Accent);
     Rod(Head+V3(.1,Side*.06,.025),Head+V3(.112,0,.036),.004,.006,White);
    }
    Finish=4;
   }
   if(Close)for(double Sign:{-1.,1.}){
     Oval(Head+V3(-.009,.077*Sign,-.012),V3(.018,.012,.030),Skin,-.21);
     Oval(Head+V3(-.009,.087*Sign,-.011),V3(.009,.004,.017),LipTones[Slot%4],-.21);
     Rod(Head+V3(.037,.068*Sign,-.083),Head+V3(.054,0,-.101),.004,.004,Carbon);
     Rod(Head+V3(-.046,.091*Sign,.052),Head+V3(.037,.068*Sign,-.083),.006,.006,Carbon);
     Rod(Head+V3(.045,.089*Sign,.041),Head+V3(.037,.068*Sign,-.083),.005,.005,Carbon);
    }
   Si=0.;Co=1.;LookCos=1.;LookSin=0.;
   for(double Sign:{-1.,1.}){
    Finish=1;
    const V3 Hood(.558,Sign*.204,.874),Hook(.605,Sign*.206,.791);
    const double Relax=pow(FMath::Max(0.,cos(Time*.31+Slot)),8.)*(1.-Standing)*(1.-Tuck);
    const V3 Hand=Hood+(Hook-Hood)*Tuck+V3(-.008,-.014*Sign,-.012)*Relax;
    const V3 Arm=Shoulder+Thorax.YAxis*(Sign*.16*Width*Fit.Taper);
    const V3 Elbow=SolveLimb(Arm,Hand,V3(-.22,(.26+.06*(Fit.Rock-1.)-.065*Tuck)*Sign,-1.),.306*Tall,.339*Tall);
    const V3 Upper=Elbow-Arm,Lower=Hand-Elbow;
    LimbStart=Vert.Num();
    Section(Arm-Upper*.21,Upper,.035,.042,Jersey,1,.8);
    Section(Arm-Upper*.10,Upper,.061,.068,Jersey,1,.4);
    Section(Arm+Upper*.05,Upper,.073,.077,Jersey,1,.02);
    Section(Arm+Upper*.22,Upper,.069,.074,Jersey,1,-.09);
    Section(Arm+Upper*.31,Upper,.064,.071,Jersey,1,-.13);
    Section(Arm+Upper*.39,Upper,.063,.072,Jersey,1,-.1);
    Section(Arm+Upper*.45,Upper,.061,.069,Jersey,1,-.12);
    Section(Arm+Upper*.54,Upper,.057,.061,Jersey,1,-.08);
    Section(Arm+Upper*.56,Upper,.057,.061,Bib,1);
    Section(Arm+Upper*.61,Upper,.055,.058,Bib,1);
    Section(Arm+Upper*.63,Upper,.054,.057,Jersey,1);
    Section(Arm+Upper*.64,Upper,.054,.057,White,1);
    Section(Arm+Upper*.704,Upper,.053,.055,White,1);
    Section(Arm+Upper*.715,Upper,.052,.054,Skin,4,-.12);
    Hinge(Elbow,Upper,Lower,.038,.041,Skin);
    Section(Elbow+Lower*.225,Lower,.042,.044,Skin,4);
    Section(Elbow+Lower*.32,Lower,.043,.046,Skin,4,.03);
    Section(Elbow+Lower*.41,Lower,.041,.044,Skin,4,-.1);
    Section(Elbow+Lower*.58,Lower,.036,.038,Skin,4,-.14);
    Section(Elbow+Lower*.81,Lower,.028,.028,Skin,4,-.08);
    Section(Elbow+Lower*.833,Lower,.029,.029,Carbon,1);
    Section(Elbow+Lower*.866,Lower,.03,.029,Jersey,1);
    Section(Elbow+Lower*.88,Lower,.03,.029,Carbon,1);
    Section(Hand,Lower,.036,.027,Carbon,1);
    Finish=0;
    if(Close){
     // A bent drop and lever remain stationary through hand transitions.
     const V3 Bend(.563,Sign*.206,.741);
     Rod(Hood,Hook,.021,.017,Carbon);
     Rod(Hook,Bend,.017,.015,Carbon);
     Rod(Bend,V3(.48,Sign*.206,.738),.015,.014,Carbon);
     Rod(Hood,V3(.623,Sign*.206,.828),.013,.008,0x485459);
     Rod(V3(.623,Sign*.206,.828),V3(.61,Sign*.206,.767),.008,.006,0x485459);
     // Fingerless glove with a curved grip. The thumb wraps the inside of
     // the hood so it remains visible from the front when descending.
     Oval(Hand+V3(-.002,0,.009),V3(.052,.038,.029),Carbon,-.26);
     Oval(Hand+V3(.001,Sign*.011,.032),V3(.029,.018,.007),Jersey,-.21);
     Rod(Hand+V3(-.012,-Sign*.027,.009),Hand+V3(.015,-Sign*.038,-.021),.014,.011,Carbon);
     Rod(Hand+V3(.015,-Sign*.038,-.021),Hand+V3(.028,-Sign*.026,-.03),.011,.008,Skin);
     for(int Finger=0;Finger<4;Finger++){
      const double U=Finger-1.5;
      const V3 Grip=Hand+V3(.038-.003*U*U,Sign*U*.015,.008-.003*U);
      const V3 Joint=Grip+V3(.008,0,-.021);
      const V3 Tip=Joint+V3(-.016,0,-.021+.002*U);
      Rod(Grip-V3(.016,0,-.011),Grip,.011,.009,Carbon);
      Rod(Grip,Joint,.009,.008,Carbon);
      Rod(Joint,Tip,.008,.007,Skin);
      Rod(Tip,Tip-V3(.014,0,.002),.007,.005,Skin);
     }
    }else Oval(Hand,V3(.055,.038,.039),Carbon);
    // Opposed crank pins. Solve both leg links in the sagittal plane.
    const V3 Pedal=Crank+V3(Sign*.17*cos(Phase),Sign*.109,-Sign*.17*sin(Phase));
    // Heel drops as the power stroke engages. Ankling softens during
    // coasting, and a higher heel clears the saddle on a standing effort.
    const double Toe=-.135-.097*Sign*cos(Phase+.53)*Pedalling-Standing*.245;
    const V3 SoleDir(cos(Toe),0,sin(Toe)),SoleUp(-sin(Toe),0,cos(Toe));
    const V3 Ankle=Pedal-SoleDir*.087+SoleUp*.078;
    const V3 Hip=Pelvis+V3(0,Sign*.087*Width,0);
    const V3 Knee=SolveLimb(Hip,Ankle,V3(1.,Sign*.036,0.),.433*Tall,.459*Tall);
    const V3 QuadMid=Hip+(Knee-Hip)*.31,Hem=Hip+(Knee-Hip)*.625;
    const V3 Calf=Knee+(Ankle-Knee)*.35,Sock=Ankle+(Knee-Ankle)*.42;
    const V3 Pin=Crank+V3(0,.079*Sign,0);
    Rod(Pin,Pedal-V3(0,.03*Sign,0),.016,.011,Carbon);
    Rod(Pedal-V3(0,.034*Sign,0),Pedal+V3(0,.034*Sign,0),.012,.011,0x414650);
    const V3 Thigh=Knee-Hip,Shin=Ankle-Knee;

    LimbStart=Vert.Num();
    Section(Hip-Thigh*.19,Thigh,.034*Width,.046,Bib,1,.88);
    Section(Hip-Thigh*.1,Thigh,.076*Width,.086,Bib,1,.45);
    Section(Hip,Thigh,.085*Width,.095,Bib,1,.09);
    Section(Hip+Thigh*.17,Thigh,.087*Width,.102*Width,Bib,1,.03);
    Section(QuadMid,Thigh,.089*Width,.101*Width,Bib,1,-.04);
    Section(Hip+Thigh*.48,Thigh,.084*Width,.093*Width,Bib,1,-.12);
    Section(Hip+Thigh*.565,Thigh,.078*Width,.086*Width,Bib,1,-.13);
    Section(Hip+Thigh*.57,Thigh,.078*Width,.086*Width,Accent,1,-.13);
    Section(Hip+Thigh*.581,Thigh,.077*Width,.085*Width,Accent,1,-.13);
    Section(Hip+Thigh*.586,Thigh,.076*Width,.084*Width,Bib,1,-.13);
    Section(Hem,Thigh,.071*Width,.078*Width,Bib,1,-.13);
    Section(Hem+Thigh*.006,Thigh,.071*Width,.078*Width,Jersey,1,-.13);
    Section(Hem+Thigh*.054,Thigh,.068*Width,.074*Width,Jersey,1,-.14);
    Section(Hem+Thigh*.06,Thigh,.067*Width,.073*Width,Skin,4,-.14);
    Section(Hip+Thigh*.756,Thigh,.059,.064,Skin,4,-.14);
    Hinge(Knee,Thigh,Shin,.047,.053,Skin);
    Section(Knee+Shin*.237,Shin,.048*Width,.051*Width,Skin,4,.09);
    Section(Calf,Shin,.052*Width,.061*Width,Skin,4);
    Section(Sock,Shin,.043,.045,Skin,4,-.15);
    Section(Sock+Shin*.005,Shin,.043,.045,Jersey,1,-.15);
    Section(Sock+Shin*.055,Shin,.04,.042,Jersey,1,-.15);
    Section(Sock+Shin*.063,Shin,.039,.041,White,1,-.12);
    Section(Knee+Shin*.68,Shin,.037,.04,White,1,-.12);
    Section(Knee+Shin*.69,Shin,.037,.039,Bib,1,-.12);
    Section(Knee+Shin*.707,Shin,.036,.038,Bib,1,-.12);
    Section(Knee+Shin*.716,Shin,.036,.038,White,1,-.12);
    Section(Knee+Shin*.84,Shin,.029,.033,White,1,-.05);
    Section(Knee+Shin*.946,Shin,.031,.033,White,1,.04);
    Section(Ankle,Shin,.029,.032,White,1);
    Finish=0;
    // Cleat is fixed beneath the ball of the foot, local x=0. The upper,
    // heel counter and outsole all share this frame and rotate about the pin.
    auto FootPoint=[&](double X,double Y,double Z){
     return Pedal+SoleDir*X+SoleUp*Z+V3(0,Y*Sign,0);
    };
    if(Close){
     Oval(FootPoint(0,0,.012),V3(.031,.033,.008),0x393f49,Toe);
     const int ShoeStart=Vert.Num();
     auto ShoeSlice=[&](double X,double HalfWidth,double Height,double Rise){
      const int K=Vert.Num();
      for(int J=0;J<14;J++){
       const double A=2.*PI*J/14.,C=cos(A),S=sin(A);
       const double Z=.029+Rise+(S>0.?Height*S:-.012*sqrt(-S));
       const double Y=HalfWidth*C*(S>0.?1.:1.12);
       const V3 Normal=V3(0,Sign*C,0)+SoleUp*S;
       const uint32 Dye=J>=8?Carbon:(X<-.134&&J<3?Jersey:White);
       Add(FootPoint(X,Y,Z),Dye,Shade(Normal),Normal);
      }
      if(K>ShoeStart)Join(K-14,K,14);
     };
     ShoeSlice(-.159,.002,.011,.025);
     ShoeSlice(-.152,.026,.058,.005);
     ShoeSlice(-.13,.037,.067,.001);
     ShoeSlice(-.097,.042,.063,0.);
     ShoeSlice(-.066,.04,.061,.003);
     ShoeSlice(-.036,.044,.046,.001);
     ShoeSlice(.004,.049,.032,0.);
     ShoeSlice(.052,.045,.028,.004);
     ShoeSlice(.088,.033,.021,.012);
     ShoeSlice(.098,.002,.006,.019);
     for(int Dial=0;Dial<2;Dial++){
      const V3 Knob=FootPoint(-.047+.035*Dial,.031,.066-.011*Dial);
      Oval(Knob,V3(.011,.009,.009),Carbon,Toe);
      Oval(Knob+V3(0,.005*Sign,0)+SoleUp*.004,V3(.008,.006,.006),Jersey,Toe);
     }
     Rod(FootPoint(-.146,.029,.043),FootPoint(-.063,.039,.038),.004,.002,Jersey);
     Rod(FootPoint(-.13,.037,.049),FootPoint(-.08,.041,.049),.003,.002,Bib);
     for(int Cross=0;Cross<3;Cross++){
      const double X=-.051+.017*Cross,TopZ=.083-.006*Cross;
      Rod(FootPoint(X,.029,TopZ-.014),FootPoint(X+.013,0,TopZ),.0017,.0017,Carbon);
      Rod(FootPoint(X+.013,0,TopZ),FootPoint(X,-.028,TopZ-.014),.0017,.0017,Carbon);
     }
     for(int Slit=0;Slit<3;Slit++){
      const double X=.023+.011*Slit;
      Rod(FootPoint(X,.043,.038),FootPoint(X+.005,.032,.051),.002,.002,0x797e84);
     }
    }else{
     Oval(FootPoint(-.026,0,.043),V3(.131,.048,.038),White,Toe);
    }
   }
  }
 };
 const int Slots=1+FMath::Min(Field.Num(),10);
 if(RiderRevision!=Revision){
  RiderRevision=Revision;
  CrankPhases.Reset();RiderTracks.Reset();
 }
 const int Previous=CrankPhases.Num();
 CrankPhases.SetNum(Slots);RiderTracks.SetNum(Slots*3);
 FBunchMesh Mesh;
 Mesh.JerseyIndex=Kit;
 Mesh.Travel=Speed;Mesh.Numbered=Field.Num()>0;
 Mesh.Stature=RiderHeight;Mesh.Mass=RiderMass;Mesh.Time=Clock;

 int Layout=Mesh.Numbered?2:1;
 TArray<int,TInlineAllocator<11>> Visible;
 for(int Id=0;Id<Slots;Id++){
  // Smooth gaps in the player frame so a 10 Hz packet never snaps a wheel backwards.
  FVector Desired=Id?Field[Id-1]:FVector(Sample,-1.65,RiderRPM);
  const bool Hidden=Id&&Desired.X>=2000000.;
  Desired.X-=Sample;
  FVector& Stage=RiderTracks[3*Id];
  FVector& State=RiderTracks[3*Id+1];
  if(Id>=Previous)CrankPhases[Id]=Id*2.4;
  FVector& Blend=RiderTracks[3*Id+2];
  if(Id>=Previous||FMath::Abs(State.X-Desired.X)>8.){
   Stage=State=Desired;
   Blend=FVector::ZeroVector;
  }
  // Two poles damp position and velocity steps when the next sample arrives.
  const double Alpha=1-exp(-15.*Dt);
  Stage=FMath::Lerp(Stage,Desired,Alpha);
  State=FMath::Lerp(State,Stage,Alpha);
  const double RPM=Age<.35?FMath::Clamp(State.Z,0.,210.):0.;
  CrankPhases[Id]=fmod(CrankPhases[Id]+RPM*Dt*PI/30.,2.*PI);
  if(Hidden||CameraMode==3||(!Id&&CameraMode==0)||State.X< -16||State.X>105)continue;
  if(Id&&CameraMode==0&&FMath::Abs(State.X)<1.3&&FMath::Abs(State.Y+1.65)<.55)continue;
  if(Id&&CameraMode>=4){
   const FVector Sight=Point(Station,-1.65,.9)-Eye;
   const FVector Offset=Point(Station+State.X,State.Y,.9)-Eye;
   const double T=FMath::Clamp(FVector::DotProduct(Sight,Offset)/FMath::Max(1.,Sight.SizeSquared()),0.,.85);
   if((Offset-T*Sight).SizeSquared()<82.*82.)continue;
  }
  Visible.Add(Id);
  Layout=Layout*3+(State.X<14.?1:2);
 }
 Mesh.Reindex=Layout!=RiderTopology;
 Mesh.Vert.Reserve(5200*Visible.Num());
 Mesh.Normals.Reserve(5200*Visible.Num());
 Mesh.Layers.Reserve(5200*Visible.Num());
 Mesh.Color.Reserve(5200*Visible.Num());
 if(Mesh.Reindex)Mesh.Faces.Reserve(45000*Visible.Num());
 for(int Id:Visible){
  const FVector& State=RiderTracks[3*Id+1];
  const double D=Station+State.X;
  Mesh.Close=State.X<14.;
  Mesh.Base=Point(D,State.Y,0);
  Mesh.Fwd=(Point(D+.55,State.Y,0)-Point(D-.55,State.Y,0)).GetSafeNormal();
  Mesh.Right=FVector::CrossProduct(FVector::UpVector,Mesh.Fwd).GetSafeNormal();
  Mesh.Up=FVector::CrossProduct(Mesh.Fwd,Mesh.Right);
  // Curvature in inverse metres. RiderLean into bends according to v*v/r.
  const FVector PrevDir=(Mesh.Base-Point(D-6.,State.Y,0)).GetSafeNormal();
  const FVector NextDir=(Point(D+6.,State.Y,0)-Mesh.Base).GetSafeNormal();
  const double BendRate=FVector::DotProduct(NextDir-PrevDir,Mesh.Right)/6.;
  const double RiderLean=FMath::Clamp(atan(BendRate*Speed*Speed/9.81),-.39,.39);
  FVector& Blend=RiderTracks[3*Id+2];
  const double GradeZ=Mesh.Fwd.Z;
  const double Spin=Age<.35?FMath::Clamp(State.Z/38.,0.,1.):0.;
  const double Attack=FMath::Max((GradeZ-.061-.009*sin(2.31*Id))*31.,(State.Z-104.-4.*sin(Id*4.1))*.078);
  const double RiseTo=FMath::Clamp(Attack,0.,1.)*Spin;
  const double Aero=FMath::Clamp((Speed-9.5-.78*sin(Id*2.7))*.205-GradeZ*6.,0.,1.)*(1.-RiseTo);
  Blend=FMath::Lerp(Blend,FVector(RiseTo,Aero,Spin),1.-exp(-4.5*Dt));
  Mesh.RoadLean=RiderLean;Mesh.Standing=Blend.X;Mesh.Tuck=Blend.Y;Mesh.Pedalling=Blend.Z;
  const FVector Upright=Mesh.Up;
  Mesh.Up=Upright*cos(RiderLean)+Mesh.Right*sin(RiderLean);
  Mesh.Right=Mesh.Right*cos(RiderLean)-Upright*sin(RiderLean);
  Mesh.Fwd*=100.;Mesh.Right*=100.;Mesh.Up*=100.;
  Mesh.Draw(Id,CrankPhases[Id],D/.338);
 }
 if(!Mesh.Vert.Num()){
  if(RiderTopology!=-1)Riders->ClearAllMeshSections();
  RiderTopology=-1;
 }else{
  if(RiderTopology==Layout)Riders->UpdateMeshSection(0,Mesh.Vert,Mesh.Normals,Mesh.Layers,Mesh.Color,{});
  else Riders->CreateMeshSection(0,Mesh.Vert,Mesh.Faces,Mesh.Normals,Mesh.Layers,Mesh.Color,{},false);
  RiderTopology=Layout;
 }
}
