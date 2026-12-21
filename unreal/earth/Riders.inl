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
  double Co=1.,Si=0.;
  FVector YawVector(const FVector& P)const{
   return FVector(Co*P.X-Si*P.Y,Si*P.X+Co*P.Y,P.Z);
  }
  double Standing=0,Tuck=0,Pedalling=0;
  void Add(FVector Local,uint32 RGB,double Light,FVector Axis=FVector::ZeroVector){
   if(Si!=0.){Local=GazePivot+YawVector(Local-GazePivot);Axis=YawVector(Axis);}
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
   Band(.272,-.004,0x384050);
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
   Band(.272,.004,0x384050);
   Join(Vert.Num()-N,First,N);
   if(Close){
    Rod(Hub-FVector(0,.059,0),Hub+FVector(0,.059,0),.018,.018,0x313b43);
    // At road speed a spoke crosses several pixels in one exposure.
    // Reduce subpixel contrast while retaining the full spin kinematics.
    const double Blur=FMath::Clamp((Travel-1.)/8.,0.,1.);
    const uint32 ShadeByte=uint32(55.+46.*Blur);
    const uint32 SpokeTone=ShadeByte*0x010101u+0x000506;
    Finish=6;
    for(int J=0;J<18;J++){
     double Angle=2.*PI*J/18-Roll;
     const FVector Rim=Hub+FVector(.274*cos(Angle),0,.274*sin(Angle));
     const FVector Flange=Hub+FVector(.016*cos(Angle+.85),J%2?.031:-.031,.016*sin(Angle+.85));
     const FVector Width=FVector(-.00133*sin(Angle),.00046,.00133*cos(Angle))*(1.-.58*Blur);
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
   Rod(Crank,Stem,.032,.024,Paint);Rod(Crank,Top,.026,.024,Paint);
   Rod(Top,Seat,.017,.013,Carbon);Rod(Top,Stem,.018,.022,Paint);
   Rod(Stem,Stem+V3(.014,0,-.10),.027,.028,Paint);
   Rod(Stem,V3(.55,0,.859),.02,.015,Carbon);
   Rod(V3(.55,-.206,.859),V3(.55,.206,.859),.014,.014,Carbon);
   Oval(Seat,V3(.13,.078,.028),Carbon);
   if(Close){
    Rod(V3(-.064,0,.431),V3(-.09,0,.60),.034,.033,White);
    Rod(V3(-.09,0,.60),V3(-.092,0,.63),.033,.021,Jersey);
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
   const V3 Pelvis(-.191+.128*Standing,Sway,1.023+SeatRise+.072*Standing+Bob);
   const double Pitch=.61-.33*Tuck-.20*Standing+Breath*.46+.012*Pedalling*sin(Phase+Slot);
   const V3 Along(cos(Pitch),0,sin(Pitch)),Across(0,1,0),Dorsal(-sin(Pitch),0,cos(Pitch));
   auto Spine=[&](double Axial,double Lateral,double Depth){
    return Pelvis+Along*(Axial*Tall)+Across*(Lateral*Width-3.15*Sway*Axial)+Dorsal*(Depth*(.45+.55*Width)+Breath*Axial);
   };
   const V3 Shoulder=Spine(.513,0,.003);
   // Fitted cross sections avoid sphere intersections at the waist,
   // preserve the shoulder blades and wrap the rear pockets around the ribs.
   Finish=1;
   const int Latitudes=Close?22:10;
   const int StartTorso=Vert.Num();
   auto Ring=[&](double Axial,double Breadth,double Depth,double Rise,uint32 Tint){
    int K=Vert.Num();
    for(int J=0;J<Latitudes;J++){
     const double A=2.*PI*J/Latitudes;
     const V3 Normal=(Dorsal*cos(A)*Breadth+Across*sin(A)*Depth).GetSafeNormal();
     // Sewn side panels, with a narrow contrasting piping line.
     uint32 Dye=Tint;
     if(Close&&Tint==Jersey){
      if(J==5||J==17)Dye=TrimTone;
      if(J==6||J==16)Dye=Bib;
     }
     Add(Spine(Axial,Breadth*sin(A),Rise+Depth*cos(A)),Dye,Shade(Normal),Normal);
    }
    if(K!=StartTorso)Join(K-Latitudes,K,Latitudes);
   };
   Ring(-.104,.004,.004,0,Bib);
   Ring(-.075,.115,.088,.007,Bib);
   Ring(-.014,.155,.124,.012,Bib);
   Ring(.077,.152,.127,.017,Bib);
   Ring(.132,.143,.120,.019,Bib);
   Ring(.135,.144,.122,.019,Jersey);
   Ring(.225,.141,.118,.027,Jersey);
   Ring(.288,.147,.124,.024,Jersey);
   Ring(.296,.148,.124,.024,Accent);
   Ring(.302,.149,.125,.024,Accent);
   Ring(.307,.151,.125,.024,Jersey);
   Ring(.358,.165,.129,.025,Jersey);
   Ring(.368,.168,.129,.025,TrimTone);
   Ring(.372,.169,.129,.025,Jersey);
   Ring(.415,.179,.128,.022,Jersey);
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
   const V3 Head=Shoulder+V3(.135-.018*Standing,0,.154-.03*Tuck);
   Rod(Shoulder,Head,.074,.060,Skin);
   // A brief shoulder check every few seconds, with a smooth return.
   const double Check=FMath::Max(0.,sin(Time*.48+Slot*2.39));
   const double Glance=(Slot%2?-.72:.72)*pow(Check,16.)*(1.-Tuck)*Pedalling;
   GazePivot=Head;Co=cos(Glance);Si=sin(Glance);
   // Skull, cheek and lower jaw taper continuously into the neck.
   const int FaceStart=Vert.Num(),FaceN=Close?18:8;
   const uint32 Stubble=Slot%2?0x704939:Skin;
   auto Profile=[&](double Z,double Brow,double BackX,double RadiusY,uint32 ShadeTone,double PitchZ){
    const int K=Vert.Num();
    for(int J=0;J<FaceN;J++){
     const double A=2.*PI*J/FaceN;
     const V3 Norm=V3(cos(A),sin(A),PitchZ).GetSafeNormal();
     Add(Head+V3(.5*(Brow+BackX)+.5*(Brow-BackX)*cos(A),RadiusY*sin(A),Z),ShadeTone,Shade(Norm),Norm);
    }
    if(K!=FaceStart)Join(K-FaceN,K,FaceN);
   };
   Profile(-.103,.062,.045,.012,Stubble,-3.);
   Profile(-.096,.080,-.001,.038,Stubble,-1.);
   Profile(-.077,.087,-.059,.057,Stubble,-.52);
   Profile(-.062,.085,-.083,.066,Skin,-.25);
   Profile(-.047,.093,-.092,.073,Skin,-.1);
   Profile(-.018,.098,-.098,.079,Skin,0.);
   Profile(.017,.094,-.097,.083,Skin,.1);
   Profile(.062,.084,-.089,.073,Skin,.4);
   Profile(.091,.058,-.068,.055,Skin,1.);
   if(Close){
    Oval(Head+V3(.098,0,-.022),V3(.014,.014,.026),Skin,.27);
    Rod(Head+V3(.091,-.015,-.055),Head+V3(.091,.015,-.055),.002,.002,0x743a32);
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
    Oval(Head+V3(.079,0,.007),V3(.043,.095,.034),0x1a495f);
    Oval(Head+V3(.111,0,.015),V3(.014,.072,.021),0x57becb);
    for(double Side:{-1.,1.}){
     Rod(Head+V3(.1,Side*.06,.023),Head+V3(-.012,Side*.086,.022),.006,.005,Accent);
     Rod(Head+V3(.1,Side*.06,.025),Head+V3(.112,0,.036),.004,.006,White);
    }
    Finish=4;
   }
   if(Close)for(double Sign:{-1.,1.}){
     Oval(Head+V3(0,.081*Sign,-.009),V3(.019,.012,.032),Skin);
     Rod(Head+V3(-.046,.091*Sign,.052),Head+V3(.037,.068*Sign,-.083),.006,.006,Carbon);
     Rod(Head+V3(.045,.089*Sign,.041),Head+V3(.037,.068*Sign,-.083),.005,.005,Carbon);
    }
   Si=0.;Co=1.;
   for(double Sign:{-1.,1.}){
    Finish=1;
    const V3 Hood(.558,Sign*.204,.874),Hook(.605,Sign*.206,.791);
    const double Relax=pow(FMath::Max(0.,cos(Time*.31+Slot)),8.)*(1.-Standing)*(1.-Tuck);
    const V3 Hand=Hood+(Hook-Hood)*Tuck+V3(-.008,-.078*Sign,-.015)*Relax;
    const V3 Arm=Shoulder+V3(0,Sign*.16*Width,0);
    const V3 Span=Hand-Arm;
    const double Flex=sqrt(FMath::Max(0.,.09*Tall*Tall-.25*Span.SizeSquared()));
    const V3 Pole(0,.19*Sign,-1.);
    const V3 Elbow=(Arm+Hand)*.5+FVector::VectorPlaneProject(Pole,Span.GetSafeNormal()).GetSafeNormal()*Flex;
    const V3 Upper=Elbow-Arm,Lower=Hand-Elbow;
    const V3 Joint=Upper.GetSafeNormal()+Lower.GetSafeNormal();
    LimbStart=Vert.Num();
    Section(Arm-Upper*.21,Upper,.035,.042,Jersey,1,.8);
    Section(Arm-Upper*.10,Upper,.061,.068,Jersey,1,.4);
    Section(Arm+Upper*.05,Upper,.073,.077,Jersey,1,.02);
    Section(Arm+Upper*.27,Upper,.066,.070,Jersey,1,-.13);
    Section(Arm+Upper*.54,Upper,.057,.061,Jersey,1,-.08);
    Section(Arm+Upper*.63,Upper,.054,.057,Jersey,1);
    Section(Arm+Upper*.64,Upper,.054,.057,White,1);
    Section(Arm+Upper*.704,Upper,.053,.055,White,1);
    Section(Arm+Upper*.715,Upper,.052,.054,Skin,4,-.12);
    Section(Arm+Upper*.846,Upper,.044,.046,Skin,4,-.14);
    Section(Elbow,Joint,.039,.043,Skin,4);
    Section(Elbow+Lower*.14,Lower,.043,.044,Skin,4,.11);
    Section(Elbow+Lower*.28,Lower,.045,.046,Skin,4);
    Section(Elbow+Lower*.58,Lower,.036,.038,Skin,4,-.14);
    Section(Elbow+Lower*.81,Lower,.028,.028,Skin,4,-.08);
    Section(Hand,Lower,.026,.023,Skin,4);
    Finish=0;
    Oval(Hand,V3(.055,.038,.039),Carbon);
    if(Close){
     Rod(Hood,Hook,.019,.016,Carbon);
     Rod(Hook,V3(.502,Sign*.206,.736),.016,.014,Carbon);
     Rod(Hood,V3(.626,Sign*.206,.808),.011,.006,0x485459);
     for(int Finger=0;Finger<3;Finger++){
      const V3 Grip=Hand+V3(.041,Sign*(Finger-1)*.014,.004);
      Rod(Grip,Grip+V3(-.005,0,-.032),.008,.007,Carbon);
     }
    }
    // Opposed crank pins. Solve both leg links in the sagittal plane.
    const V3 Pedal=Crank+V3(Sign*.17*cos(Phase),Sign*.109,-Sign*.17*sin(Phase));
    const double Toe=-.14-.11*Sign*cos(Phase)-Standing*.28;
    const V3 SoleDir(cos(Toe),0,sin(Toe)),SoleUp(-sin(Toe),0,cos(Toe));
    const V3 Ankle=Pedal-SoleDir*.087+SoleUp*.078;
    const V3 Hip=Pelvis+V3(0,Sign*.087*Width,0);
    const V3 Reach=Ankle-Hip;
    const double Lift=sqrt(FMath::Max(0.,.446*.446*Tall*Tall-.25*Reach.SizeSquared()));
    const V3 Knee=(Hip+Ankle)*.5+V3(-Reach.Z,0,Reach.X).GetSafeNormal()*Lift;
    const V3 QuadMid=Hip+(Knee-Hip)*.31,Hem=Hip+(Knee-Hip)*.625;
    const V3 Calf=Knee+(Ankle-Knee)*.35,Sock=Ankle+(Knee-Ankle)*.42;
    const V3 Pin=Crank+V3(0,.079*Sign,0);
    Rod(Pin,Pedal-V3(0,.03*Sign,0),.016,.011,Carbon);
    Rod(Pedal-V3(0,.034*Sign,0),Pedal+V3(0,.034*Sign,0),.012,.011,0x414650);
    const V3 Thigh=Knee-Hip,Shin=Ankle-Knee;
    const V3 Kneecap=Thigh.GetSafeNormal()+Shin.GetSafeNormal();
    LimbStart=Vert.Num();
    Section(Hip-Thigh*.19,Thigh,.034*Width,.046,Bib,1,.88);
    Section(Hip-Thigh*.1,Thigh,.076*Width,.086,Bib,1,.45);
    Section(Hip,Thigh,.085*Width,.095,Bib,1,.09);
    Section(QuadMid,Thigh,.089*Width,.101*Width,Bib,1,-.04);
    Section(Hem,Thigh,.071*Width,.078*Width,Bib,1,-.13);
    Section(Hem+Thigh*.006,Thigh,.071*Width,.078*Width,Jersey,1,-.13);
    Section(Hem+Thigh*.054,Thigh,.068*Width,.074*Width,Jersey,1,-.14);
    Section(Hem+Thigh*.06,Thigh,.067*Width,.073*Width,Skin,4,-.14);
    Section(Hip+Thigh*.825,Thigh,.057,.062,Skin,4,-.12);
    Section(Knee,Kneecap,.049,.059,Skin,4);
    Section(Knee+Shin*.15,Shin,.047,.048,Skin,4,.04);
    Section(Calf,Shin,.052*Width,.061*Width,Skin,4);
    Section(Sock,Shin,.043,.045,Skin,4,-.15);
    Section(Sock+Shin*.005,Shin,.043,.045,Jersey,1,-.15);
    Section(Sock+Shin*.055,Shin,.04,.042,Jersey,1,-.15);
    Section(Sock+Shin*.063,Shin,.039,.041,White,1,-.12);
    Section(Knee+Shin*.84,Shin,.029,.033,White,1,-.05);
    Section(Ankle,Shin,.029,.032,White,1);
    Finish=0;
    const V3 Sole=Pedal-SoleDir*.026+SoleUp*.013;
    Oval(Sole+SoleUp*.03,V3(.131,.048,.038),White,Toe);
    if(Close){
     Rod(Sole+SoleUp*.063+SoleDir*.03-V3(0,.03,0),Sole+SoleUp*.063+SoleDir*.03+V3(0,.03,0),.007,.007,Jersey);
     Oval(Sole,V3(.136,.048,.012),Carbon,Toe);
     Oval(Ankle-SoleDir*.018-SoleUp*.013,V3(.058,.042,.046),White,Toe);
     Oval(Ankle-SoleDir*.069-SoleUp*.02,V3(.015,.032,.022),Carbon,Toe);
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
