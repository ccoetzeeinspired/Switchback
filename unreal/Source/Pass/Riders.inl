// Included in ACoastMode::Tick. One dynamic, collision-free mesh for the bunch.
// Reuse the index buffer when only pose, colour or rider identity changes.
if(Riders){
 struct FBunchMesh {
  TArray<FVector> Vert;
  TArray<FColor> Color;
  TArray<int32> Faces;
  FVector Base, Fwd, Right, Up;
  bool Close=false,Reindex=true;
  uint32 JerseyIndex=0;
  double Ambient=1;
  void Add(FVector Local,uint32 RGB,double Light){
   Vert.Add(Base+Fwd*Local.X+Right*Local.Y+Up*Local.Z);
   auto Channel=[&Light](uint32 Byte){
    double K=FMath::Min(1.,(Byte&255)*Light/255.);
    return uint8(255*K*K*sqrt(K)+.5);
   };
   Light*=Ambient;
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
    Add((End?B:A)+Norm*(End?S:R),RGB,Shade(Norm));
   }
   Join(K,K+N,N);
  }
  void Oval(FVector P,FVector Size,uint32 RGB,double Pitch=0){
   int N=Close?9:5,M=Close?5:3;
   double C=cos(Pitch),S=sin(Pitch);
   for(int I=0;I<=M;I++){
    double Phi=PI*(double(I)/M-.5);
    int K=Vert.Num();
    for(int J=0;J<N;J++){
     double Angle=2.*PI*J/N;
     FVector Norm(cos(Phi)*cos(Angle),cos(Phi)*sin(Angle),sin(Phi));
     FVector Q=Size*Norm;
     Add(P+FVector(C*Q.X-S*Q.Z,Q.Y,S*Q.X+C*Q.Z),RGB,Shade(Norm));
    }
    if(I)Join(K-N,K,N);
   }
  }
  void Wheel(FVector Hub,double Roll){
   int N=Close?24:12;
   int First=Vert.Num();
   for(int Band=0;Band<4;Band++){
    double Radius=(Band==0||Band==3)?.288:.338;
    for(int J=0;J<N;J++){
     double Angle=2.*PI*J/N;
     Add(Hub+FVector(Radius*cos(Angle),Band<2?-.016:.016,Radius*sin(Angle)),
         Band==1||Band==2?0x1c2331:0x424857,.92+.16*sin(Angle));
    }
    if(Band>0)Join(First+(Band-1)*N,First+Band*N,N);
   }
   Join(First+3*N,First,N);
   if(Close){
    for(int J=0;J<10;J++){
     double Angle=2.*PI*J/10-Roll;
     Rod(Hub,Hub+FVector(.30*cos(Angle),0,.30*sin(Angle)),.003,.002,0x909baa);
    }
   }
  }
  void Draw(int Slot,double Phase,double Roll){
   using V3=FVector;
   const uint32 Kits[]={0xff642a,0xfac846,0xe03e7f,0x26c9be,0x9854dd,0x84cf42,0x4087fb,0xfe905a,0xf9ead4,0x66e5b9,0xafd1f8};
   const uint32 Personal[]={0xff642a,0x009bdf,0x94da30,0xb13392,0xffdd04,0xf7f7ef};
   const uint32 SkinTones[]={0xce8658,0x995437,0xf1b28a,0xb06c49};
   const uint32 Skin=SkinTones[Slot%4], Jersey=Slot?Kits[Slot]:Personal[JerseyIndex], Bib=0x222943, White=0xfff6df;
   const uint32 Paint=Jersey, Carbon=0x1b2233;
   const V3 Back(-.48,0,.34),Front(.55,0,.34),Crank(-.055,0,.282);
   const V3 Seat(-.208,0,.954),Top(-.17,0,.743),Stem(.40,0,.812);
   Oval(V3(.06,.12,.023),V3(.93,.18,.006),0x424957);
   Wheel(Back,Roll);Wheel(Front,Roll);
   Rod(Back,Top,.013,.015,Paint);Rod(Back,Crank,.018,.021,Carbon);
   Rod(Crank,Stem,.032,.024,Paint);Rod(Crank,Top,.026,.024,Paint);
   Rod(Top,Seat,.017,.013,Carbon);Rod(Top,Stem,.018,.022,Paint);
   Rod(Stem,Front,.026,.013,Paint);
   Rod(Stem,V3(.55,0,.859),.02,.015,Carbon);
   Rod(V3(.55,-.206,.859),V3(.55,.206,.859),.014,.014,Carbon);
   Oval(Seat,V3(.13,.078,.028),Carbon);
   if(Close){
    Rod(V3(-.064,0,.431),V3(-.09,0,.60),.034,.033,White);
    Rod(V3(-.09,0,.60),V3(-.092,0,.63),.033,.021,Jersey);
    Oval(V3(-.055,.058,.282),V3(.094,.007,.094),0x535b65);
    for(double Sign:{-1.,1.})
     Rod(Back+V3(0,.058,Sign*.032),Crank+V3(0,.058,Sign*.09),.004,.004,0x9da8b1);
    Oval(V3(-.284,0,.868),V3(.012,.026,.022),0xff3222);
   }
   // Side-to-side transfer at the hips, shoulders counterbalance.
   const double Sway=.018*sin(Phase),Bob=.006*cos(2*Phase);
   const V3 Pelvis(-.187,Sway,1.02+Bob),Shoulder(.237,-Sway,1.316+Bob);
   Oval(Pelvis,V3(.164,.166,.124),Bib,.25);
   Oval(Pelvis+V3(.095,0,.084),V3(.184,.145,.121),Bib,.62);
   Oval(Pelvis+V3(.265,-Sway,.198),V3(.288,.176,.133),Jersey,.63);
   Oval(Shoulder,V3(.134,.211,.119),Jersey,.53);
   if(Close){
    // Two rear pockets with a reflective strip below the shoulder blades.
    for(double Sign:{-1.,1.}){
     Oval(V3(-.097,Sway+Sign*.059,1.225+Bob),V3(.076,.063,.012),Jersey,.64);
     Rod(V3(-.110,Sway+Sign*.015,1.258+Bob),V3(-.105,Sway+Sign*.105,1.247+Bob),.009,.009,White);
     Rod(V3(.047,-Sway,1.398+Bob),V3(-.037,-Sway+Sign*.076,1.344+Bob),.014,.014,White);
    }
   }
   const V3 Head(.374,-Sway,1.468+Bob);
   Rod(Shoulder,Head,.077,.065,Skin);
   Oval(Head,V3(.103,.089,.125),Skin,-.22);
   Oval(Head+V3(-.021,0,.063),V3(.157,.114,.094),Slot?Jersey:White,-.15);
   if(Close){
    Oval(Head+V3(.08,0,.007),V3(.041,.103,.037),0x257c9b);
    for(int J=-1;J<=1;J++)
     Oval(Head+V3(-.053,J*.051,.132-.011*FMath::Abs(J)),V3(.082,.012,.022),Carbon,-.12);
   }
   for(double Sign:{-1.,1.}){
    const V3 Hand(.558,Sign*.204,.874),Elbow(.284,Sign*.231,1.036);
    const V3 Arm=Shoulder+V3(0,Sign*.160,0);
    const V3 Cuff=Arm+(Elbow-Arm)*.67;
    Rod(Arm,Cuff,.083,.059,Jersey);
    Rod(Cuff,Cuff+(Elbow-Arm)*.09,.060,.056,White);
    Rod(Cuff,Elbow,.055,.045,Skin);
    Rod(Elbow,Hand,.049,.031,Skin);
    Oval(Hand,V3(.054,.039,.04),Carbon);
    if(Close){
     const V3 Hook(.605,Sign*.206,.791);
     Rod(Hand,Hook,.019,.016,Carbon);
     Rod(Hook,V3(.502,Sign*.206,.736),.016,.014,Carbon);
    }
    // Opposed crank pins. Solve both leg links in the sagittal plane.
    const V3 Pedal=Crank+V3(Sign*.17*cos(Phase),Sign*.109,-Sign*.17*sin(Phase));
    const V3 Ankle=Pedal+V3(-.087,0,.08+.017*Sign*cos(Phase));
    const V3 Hip=Pelvis+V3(0,Sign*.087,0);
    const V3 Reach=Ankle-Hip;
    const double Lift=sqrt(FMath::Max(0.,.437*.437-.25*Reach.SizeSquared()));
    const V3 Knee=(Hip+Ankle)*.5+V3(-Reach.Z,0,Reach.X).GetSafeNormal()*Lift;
    const V3 Hem=Hip+(Knee-Hip)*.63,Calf=Knee+(Ankle-Knee)*.42;
    Rod(Crank,Pedal,.013,.011,Carbon);
    Rod(Hip,Hem,.088,.076,Bib);
    Rod(Hem,Hem+(Knee-Hip)*.06,.077,.072,Jersey);
    Rod(Hem,Knee,.071,.055,Skin);
    Oval(Knee,V3(.057,.053,.060),Skin);
    Rod(Knee,Calf,.05,.058,Skin);
    Rod(Calf,Ankle,.058,.029,Skin);
    Rod(Ankle,Ankle+(Knee-Ankle)*.38,.033,.051,White);
    Oval(Pedal+V3(-.024,0,.042),V3(.133,.049,.047),White,-.16);
   }
  }
 };
 const int Slots=1+FMath::Min(Field.Num(),10);
 if(RiderRevision!=Revision){
  RiderRevision=Revision;
  CrankPhases.Reset();RiderTracks.Reset();
 }
 const int Previous=CrankPhases.Num();
 CrankPhases.SetNum(Slots);RiderTracks.SetNum(Slots*2);
 FBunchMesh Mesh;
 Mesh.JerseyIndex=Kit;
 Mesh.Ambient=(SunMode==2?.80:1.)*(WeatherMode==2?.89:1.);
 int Layout=1;
 TArray<int,TInlineAllocator<11>> Visible;
 for(int Id=0;Id<Slots;Id++){
  // Smooth gaps in the player frame so a 10 Hz packet never snaps a wheel backwards.
  FVector Desired=Id?Field[Id-1]:FVector(Sample,-1.65,RiderRPM);
  const bool Hidden=Id&&Desired.X>=2000000.;
  Desired.X-=Sample;
  FVector& Stage=RiderTracks[2*Id];
  FVector& State=RiderTracks[2*Id+1];
  if(Id>=Previous)CrankPhases[Id]=Id*2.4;
  if(Id>=Previous||FMath::Abs(State.X-Desired.X)>8.)Stage=State=Desired;
  // Two poles damp position and velocity steps when the next sample arrives.
  const double Alpha=1-exp(-15.*Dt);
  Stage=FMath::Lerp(Stage,Desired,Alpha);
  State=FMath::Lerp(State,Stage,Alpha);
  const double RPM=Age<.35?FMath::Clamp(State.Z,0.,210.):0.;
  CrankPhases[Id]=fmod(CrankPhases[Id]+RPM*Dt*PI/30.,2.*PI);
  if(Hidden||CameraMode==3||(!Id&&CameraMode==0)||State.X< -16||State.X>105)continue;
  if(Id&&CameraMode==0&&FMath::Abs(State.X)<1.3&&FMath::Abs(State.Y+1.65)<.55)continue;
  Visible.Add(Id);
  Layout=Layout*3+(State.X<14.?1:2);
 }
 Mesh.Reindex=Layout!=RiderTopology;
 Mesh.Vert.Reserve(2200*Visible.Num());
 Mesh.Color.Reserve(2200*Visible.Num());
 if(Mesh.Reindex)Mesh.Faces.Reserve(18000*Visible.Num());
 for(int Id:Visible){
  const FVector& State=RiderTracks[2*Id+1];
  const double D=Station+State.X;
  Mesh.Close=State.X<14.;
  Mesh.Base=Point(D,State.Y,0);
  Mesh.Fwd=(Point(D+.55,State.Y,0)-Point(D-.55,State.Y,0)).GetSafeNormal();
  Mesh.Right=FVector::CrossProduct(FVector::UpVector,Mesh.Fwd).GetSafeNormal();
  Mesh.Up=FVector::CrossProduct(Mesh.Fwd,Mesh.Right);
  Mesh.Fwd*=100.;Mesh.Right*=100.;Mesh.Up*=100.;
  Mesh.Draw(Id,CrankPhases[Id],D/.338);
 }
 if(!Mesh.Vert.Num()){
  if(RiderTopology!=-1)Riders->ClearAllMeshSections();
  RiderTopology=-1;
 }else{
  if(RiderTopology==Layout)Riders->UpdateMeshSection(0,Mesh.Vert,{},{},Mesh.Color,{});
  else Riders->CreateMeshSection(0,Mesh.Vert,Mesh.Faces,{},{},Mesh.Color,{},false);
  RiderTopology=Layout;
 }
}
