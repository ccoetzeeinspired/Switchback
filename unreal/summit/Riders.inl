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
  double Travel=0.;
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
   const double Tall=Slot?1.+.055*sin(Slot*11.):FMath::Clamp(Stature/177.,.91,1.09);
   const double Width=Slot?1.+.13*cos(Slot*2.4):FMath::Clamp(sqrt(Mass/73.)/Tall,.83,1.22);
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
   const double Sway=(.011+.046*Standing)*sin(Phase)*Pedalling;
   const double Bob=(.005+.018*Standing)*cos(2*Phase)*Pedalling;
   const V3 Pelvis(-.191+.128*Standing,Sway,1.023+SeatRise+.055*Standing+Bob);
   const double Pitch=.61-.33*Tuck-.20*Standing+Breath*.46+.012*Pedalling*sin(Phase+Slot);
   const V3 Along(cos(Pitch),0,sin(Pitch)),Across(0,1,0),Dorsal(-sin(Pitch),0,cos(Pitch));
   auto Spine=[&](double Axial,double Lateral,double Depth){
    return Pelvis+Along*(Axial*Tall)+Across*(Lateral*Width-3.15*Sway*Axial)+Dorsal*(Depth*(.45+.55*Width)+Breath*Axial);
   };
   const V3 Shoulder=Spine(.513,0,.003);
   // Fitted cross sections avoid sphere intersections at the waist,
   // preserve the shoulder blades and wrap the rear pockets around the ribs.
   Finish=1;
   const int Latitudes=Close?32:10;
   const int StartTorso=Vert.Num();
   auto Ring=[&](double Axial,double Breadth,double Depth,double Rise,uint32 Tint){
    int K=Vert.Num();
    for(int J=0;J<Latitudes;J++){
     const double A=2.*PI*J/Latitudes;
     const V3 Normal=(Dorsal*cos(A)*Breadth+Across*sin(A)*Depth).GetSafeNormal();
     // Sewn side panels, with a narrow contrasting piping line.
     uint32 Dye=Tint;
     if(Close&&Tint==Jersey){
      const int Arc=FMath::Min(J,Latitudes-J);
      if(Arc==7)Dye=TrimTone;
      if(Arc==8||Arc==9)Dye=Bib;
      if(Arc==16)Dye=Accent;
     }
     // Paired shoulder blades and pecs sit either side of the centre seams.
     const double Pair=FMath::Square(sin(2.*A));
     const double BladeLift=.016*exp(-FMath::Square((Axial-.433)/.082));
     const double Belly=.008*exp(-FMath::Square((Axial-.24)/.11));
     const double Contour=Depth+Pair*BladeLift+(cos(A)<0.?Belly:0.);
     Add(Spine(Axial,Breadth*sin(A),Rise+Contour*cos(A)),Dye,Shade(Normal),Normal);
    }
    if(K!=StartTorso)Join(K-Latitudes,K,Latitudes);
   };
   Ring(-.104,.004,.004,0,Bib);
   Ring(-.075,.115,.088,.007,Bib);
   Ring(-.014,.155,.124,.012,Bib);
   Ring(.077,.152,.127,.017,Bib);
   Ring(.132,.143,.120,.019,Bib);
   Ring(.135,.144,.122,.019,Jersey);
   Ring(.144,.146,.121,.021,Accent);
   Ring(.149,.146,.121,.021,Jersey);
   Ring(.184,.141,.116,.026,Jersey);
   Ring(.195,.143,.119,.027,Jersey);
   Ring(.206,.14,.117,.026,Jersey);
   Ring(.225,.141,.118,.027,Jersey);
   Ring(.288,.147,.124,.024,Jersey);
   Ring(.296,.148,.124,.024,Accent);
   Ring(.302,.149,.125,.024,Accent);
   Ring(.307,.151,.125,.024,Jersey);
   Ring(.358,.165,.129,.025,Jersey);
   Ring(.368,.168,.129,.025,Jersey);
   Ring(.372,.169,.129,.025,Jersey);
   Ring(.415,.179,.128,.022,Jersey);
   Ring(.454,.19,.124,.012,Jersey);
   Ring(.488,.19,.115,.004,Jersey);
   Ring(.545,.175,.086,0,Jersey);
   Ring(.562,.14,.078,0,Accent);
   Ring(.58,.102,.062,0,Jersey);
   Ring(.595,.008,.008,0,Bib);
   if(Close){
    for(int Pouch=-1;Pouch<=1;Pouch++){
     const double Yp=Pouch*.079,Inset=FMath::Abs(Pouch)*.024;
     Oval(Spine(.212,Yp,.142-Inset),V3(.078*Tall,.041*Width,.019),Jersey,Pitch);
     Rod(Spine(.267,Yp-.033,.155-Inset),Spine(.267,Yp+.033,.155-Inset),.004,.004,Accent);
     Rod(Spine(.164,Yp-.035,.142-Inset),Spine(.255,Yp-.035,.155-Inset),.0023,.0023,Bib);
    }
    // A white mountain crest and two shoulder seams.
    for(double Side:{-1.,1.}){
     Rod(Spine(.469,0,.134),Spine(.389,.064*Side,.151),.012,.011,Accent);
     Rod(Spine(.387,.023*Side,.155),Spine(.365,.042*Side,.15),.008,.007,White);
     Rod(Spine(.497,.095*Side,.105),Spine(.468,.155*Side,.08),.007,.005,White);
    }
   }
   Finish=4;
   const double Nod=.004*Pedalling*sin(2.*Phase-.86)+.35*Breath;
   const V3 Head=Shoulder+V3(.135-.018*Standing+Nod,-.24*Sway,.154-.03*Tuck-Nod);
   const V3 Nape=Head+V3(-.037,0,-.035);
   Rod(Shoulder,Nape,.081,.061,Skin);
   if(Close){
    Rod(Shoulder,Shoulder+(Nape-Shoulder)*.42,.096,.085,Jersey);
    Rod(Shoulder+(Nape-Shoulder)*.42,Shoulder+(Nape-Shoulder)*.478,.085,.082,Accent);
   }
   // A brief shoulder check every few seconds, with a smooth return.
   const double Check=FMath::Max(0.,sin(Time*.48+Slot*2.39));
   const double Glance=(Slot%2?-.72:.72)*pow(Check,16.)*(1.-Tuck)*Pedalling;
   GazePivot=Head;Co=cos(Glance);Si=sin(Glance);
   // Tiny pitch shift under effort, with a downward glance toward the stem.
   const double Look=-.055-.06*Tuck+.022*sin(Time*1.91+Slot)
      -.145*pow(FMath::Max(0.,sin(Time*.37+Slot*1.93)),28.);
   LookCos=cos(Look);LookSin=sin(Look);
   // Skull, cheek and lower jaw taper continuously into the neck.
   const int FaceStart=Vert.Num(),FaceN=Close?28:8;
   const uint32 Stubble=Slot%3==1?0x634239:Skin;
   const uint32 LipTones[]={0xaa6152,0x784433,0xb87367,0x8d5144};
   auto Profile=[&](double Z,double Brow,double BackX,double RadiusY,uint32 ShadeTone,double PitchZ){
    const int K=Vert.Num();
    for(int J=0;J<FaceN;J++){
     const double A=2.*PI*J/FaceN;
     const V3 Norm=V3(cos(A),sin(A),PitchZ).GetSafeNormal();
     const double Muzzle=FMath::Max(0.,cos(A));
     const double Nose=exp(-FMath::Square((Z+.032)/.013))*pow(Muzzle,38.);
     const double Cheek=exp(-FMath::Square((Z+.033)/.022))*FMath::Square(sin(2.*A))*Muzzle;
     const double X=.5*(Brow+BackX)+.5*(Brow-BackX)*cos(A)+.026*Nose+.009*Cheek;
     const double Y=(RadiusY+.006*Cheek)*sin(A);
     const uint32 Pigment=(Z>-.064&&Z<-.05&&Muzzle>.966)?LipTones[Slot%4]:ShadeTone;
     Add(Head+V3(X,Y,Z),Pigment,Shade(Norm),Norm);
    }
    if(K!=FaceStart)Join(K-FaceN,K,FaceN);
   };
   Profile(-.101,.065,.039,.009,Stubble,-3.);
   Profile(-.097,.077,.021,.026,Stubble,-1.5);
   Profile(-.088,.084,-.012,.044,Stubble,-.8);
   Profile(-.079,.084,-.040,.053,Stubble,-.48);
   Profile(-.068,.081,-.063,.059,Stubble,-.13);
   Profile(-.062,.087,-.071,.061,Skin,-.25);
   Profile(-.058,.091,-.075,.063,Skin,-.11);
   Profile(-.056,.088,-.078,.064,Skin,-.08);
   Profile(-.053,.092,-.081,.066,Skin,-.09);
   Profile(-.048,.089,-.084,.067,Skin,-.1);
   Profile(-.042,.089,-.088,.069,Skin,-.23);
   Profile(-.037,.092,-.091,.071,Skin,-.33);
   Profile(-.031,.093,-.094,.073,Skin,-.11);
   Profile(-.026,.094,-.096,.074,Skin,.15);
   Profile(-.014,.093,-.098,.077,Skin,.14);
   Profile(.017,.094,-.097,.080,Skin,.1);
   Profile(.062,.084,-.089,.073,Skin,.4);
   Profile(.091,.058,-.068,.055,Skin,1.);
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
     const V3 Radius(.149,.109,.091);
     const V3 Q=U*Radius*(Vent?.96:1.),G=U/Radius;
     const double C0=cos(-.16),S0=sin(-.16);
     Add(Head+V3(-.018+C0*Q.X-S0*Q.Z,Q.Y,.061+S0*Q.X+C0*Q.Z),
         Vent||U.Z<-.25?Carbon:Lid,Shade(U),V3(C0*G.X-S0*G.Z,G.Y,S0*G.X+C0*G.Z));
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
      Add(Head+V3(.024+(.094+H*.15)*cos(A),.094*sin(A),H),Row==3?Accent:Row==2?0x66d6eb:Row==1?0x157696:0x142e53,1.,Lens);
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
    const double RollBack=Sign*Pedalling*(.007+.012*Standing)*sin(Phase-.6);
    const V3 Arm=Shoulder+V3(-RollBack,Sign*.16*Width,RollBack*.46);
    const V3 Elbow=SolveLimb(Arm,Hand,V3(-.22,.26*Sign,-1.),.306*Tall,.339*Tall);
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
 Mesh.Travel=Speed;
 Mesh.Stature=RiderHeight;Mesh.Mass=RiderMass;Mesh.Time=Clock;

 int Layout=1;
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
  const double Attack=FMath::Max((GradeZ-.061)*31.,(State.Z-104.)*.078);
  const double RiseTo=FMath::Clamp(Attack,0.,1.)*Spin;
  const double Aero=FMath::Clamp((Speed-9.5)*.205-GradeZ*6.,0.,1.)*(1.-RiseTo);
  Blend=FMath::Lerp(Blend,FVector(RiseTo,Aero,Spin),1.-exp(-4.5*Dt));
  Mesh.Standing=Blend.X;Mesh.Tuck=Blend.Y;Mesh.Pedalling=Blend.Z;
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
