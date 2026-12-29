// The sites use the peninsula pack's projected metre grid. Dimensions and
// ornaments are original interpretations. Keep the existing block unless the
// complete replacement envelope clears every approach to the site.
TSet<int> Represented;
struct FSiteDef {double X,Y,Dx,Dy,SideSign,HalfLong,HalfWide;int Kind;};
constexpr FSiteDef Heritage[]={
 {16295.04,9854.31,.651,-.759,1.,7.5,3.45,0},
 {18432.48,16505.90,.906,.423,-1.,9.6,2.5,1},
 {20068.48,31066.05,-.35,.937,1.,21.,5.98,2},
 {19998.13,31155.52,-.37,.929,-1.,9.4,5.2,3}
};
for(const auto& SiteData:Heritage){
 const FVector2D SiteXY(SiteData.X,SiteData.Y);
 if((SiteXY-Base).SizeSquared()>485.*485.||!Corridor)continue;
 const auto Long=FVector2D(SiteData.Dx,SiteData.Dy).GetSafeNormal();
 const auto Front=FVector2D(-Long.Y,Long.X)*SiteData.SideSign;
 const auto End=Long*SiteData.HalfLong,Edge=Front*SiteData.HalfWide;
 const FVector2D SiteRing[]={SiteXY-End-Edge,SiteXY+End-Edge,SiteXY+End+Edge,SiteXY-End+Edge};
 if(Corridor->Hits(MakeArrayView(SiteRing),SiteXY,7.))continue;
 if(SiteData.Kind>=2)for(int Idx:Nearby){
  const auto& Existing=Earth->Features[Idx];
  if(!Existing.Road&&(Existing.Centre-SiteXY).SizeSquared()<1.)Represented.Add(Idx);
 }
 ++IdentitySites;
 Viewpoints.Add(SiteXY);
 FBox2D SiteBox(ForceInit);
 for(const auto& Vertex:SiteRing)SiteBox+=Vertex;
 AddLot(SiteBox);
 double StreetH=0;
 const double SiteGap=RoadNear(SiteXY,StreetH);
 const double SiteZ=SiteGap<32.?FMath::Lerp(StreetH,HeightOnMesh(SiteXY),FMath::Clamp((SiteGap-17.)/15.,0.,1.)):HeightOnMesh(SiteXY);
 auto Pt=[&](double X,double Y,double Z){return Position(SiteXY+Long*X+Front*Y,SiteZ+Z);};
 auto Box=[&](double X,double Y,double W,double D,double Low,double High,uint32 Paint,int Mat=0){
  const double X0=X-W*.5,X1=X+W*.5,Y0=Y-D*.5,Y1=Y+D*.5;
  const auto A=Pt(X0,Y0,Low),B0=Pt(X1,Y0,Low),D0=Pt(X1,Y1,Low),E=Pt(X0,Y1,Low);
  const auto UpM=FVector(0.,0.,100.*(High-Low));
  SetSurface(Mat);
  Quad(A,B0,B0+UpM,A+UpM,Paint,.90,1.1);Quad(B0,D0,D0+UpM,B0+UpM,Paint,.87,1.1);
  Quad(D0,E,E+UpM,D0+UpM,Paint,.91,1.09);Quad(E,A,A+UpM,E+UpM,Paint,.84,1.1);
  SetSurface(0);
  Quad(A+UpM,B0+UpM,D0+UpM,E+UpM,Paint,1.07);
  if(Low>0.)Quad(A,B0,D0,E,Paint,.63);
 };
 auto HipCap=[&](double X,double Y,double W,double D,double Z0,double Z1,double R,uint32 Hue,int Mat){
  const auto A=Pt(X-W,Y-D,Z0),B0=Pt(X+W,Y-D,Z0),D0=Pt(X+W,Y+D,Z0),E=Pt(X-W,Y+D,Z0);
  const auto L=Pt(X-R,Y,Z1),H=Pt(X+R,Y,Z1);
  SetSurface(Mat);Quad(A,B0,H,L,Hue);Quad(D0,E,L,H,Hue);Quad(A,E,L,L,Hue);Quad(B0,D0,H,H,Hue);SetSurface(0);
 };
 auto Beam=[&](FVector A,FVector B0,double R,uint32 Tone){
  const auto Ray=(B0-A).GetSafeNormal();
  const auto E1=(Ray^(FMath::Abs(Ray.Z)<.95?FVector::UpVector:FVector::RightVector)).GetSafeNormal();
  const auto E2=Ray^E1;
  auto Offset=[&](double A0){return (E1*cos(A0)+E2*sin(A0))*(100.*R);};
  for(int N0=0;N0<6;N0++){
   const auto U=Offset(N0*PI/3.),W=Offset((N0+1)*PI/3.);
   Quad(A+U,A+W,B0+W,B0+U,Tone,.91,1.09);
  }
 };
 constexpr uint32 Sand=0xe4caa1,White=0xf6eee0,Steel=0x283435,Bronze=0x485c50;
 SetSurface(0);
 if(SiteData.Kind==0){
  for(int K=0;K<5;K++)Box(0,0,14.-.63*K,6.4-.54*K,K==0?-6.:.19*K,.19*(K+1),Sand,58);
  Box(0,0,10.8,2.94,.94,2.15,0xcfad84,58);
  Box(0,0,3.5,3.04,2.,3.,Sand,58);Box(0,0,2.81,2.53,3.,9.84,Sand,58);
  Box(0,0,3.,2.73,9.83,10.14,0xd4ba95);Box(0,0,2.57,2.44,10.14,10.48,Sand);
  Box(0,1.28,1.39,.114,3.41,5.55,Bronze);
  for(int K=-1;K<=1;++K){
   const double X=K*4.32,Z=K==0?10.48:3.65;
   if(K!=0){
    Box(X,0,1.99,2.21,2.,3.5,Sand,58);Box(X,0,2.25,2.52,3.48,3.65,0xceb085);
    Box(X,1.16,1.38,.18,1.4,3.12,Bronze);
   }
   const auto Torso=Pt(X,.14,Z+1.27);
   for(double Sg:{-1.,1.}){
    Beam(Pt(X+Sg*.25,Sg*.27,Z),Pt(X+Sg*.16,.04,Z+.96),.145,Bronze);
    Beam(Torso,Pt(X+Sg*(K==0?.92:.54),.35,Z+(K==0?1.98:1.07)),.105,Bronze);
    if(K==0){
     const auto Tail=Pt(X+Sg*.13,-.13,Z+.92),Tip=Pt(X+Sg*1.29,-.63,Z+2.87);
     Quad(Tail,Pt(X+Sg*.96,-.62,Z+1.8),Tip,Pt(X,-.16,Z+1.6),Bronze);
     for(int F=1;F<=5;++F)Beam(Tail,Pt(X+Sg*(.66+.114*F),-.66,Z+2.95-F*.11),.057,0x526854);
    }
   }
   Beam(Pt(X,0,Z+.8),Pt(X,.15,Z+1.56),.309,Bronze);
   Beam(Pt(X,.16,Z+1.55),Pt(X,.22,Z+1.96),.191,Bronze);
  }
 }else if(SiteData.Kind==1){
  for(double Sg:{-1.,1.}){
   for(int J=0;J<2;++J){
    const double X=Sg*(J?7.84:2.88),High=J?2.59:3.87;
    Box(X,0,1.14,1.12,-3.,.66,Sand,58);Box(X,0,.94,.92,.66,High,White);
    Box(X,0,1.21,1.19,High,High+.22,White);
    HipCap(X,0,.56,.56,High+.22,High+.49,.001,White,0);
    Beam(Pt(X,0,High+.44),Pt(X,0,High+.86),.18,White);
   }
   Box(Sg*5.39,0,4.45,.59,-2.,.64,White);
   for(int K=0;K<19;++K){
    const double X=3.24+.22*K;
    Box(X*Sg,0,.052,.053,.63,2.07,Steel);
   }
   for(int K=0;K<14;K++){
    const double X=K*.175;
    Box(X*Sg,0,.055,.061,.13,2.52+.65*cos(X*1.22),Steel);
   }
   Box(5.39*Sg,0,4.54,.084,1.84,1.94,Steel);Box(1.27*Sg,0,2.53,.09,.3,.41,Steel);
   for(int K=0;K<14;K++){
    const double X=K*.175;
    Beam(Pt(X*Sg,0,2.31+.64*cos(X*1.22)),Pt((X+.175)*Sg,0,2.31+.64*cos((X+.175)*1.22)),.059,Steel);
   }
  }
 }else if(SiteData.Kind==2){
  constexpr uint32 Brick=0xb46343,Timber=0x65463b,Pane=0x253947,Tile=0x935340;
  Box(0,0,39.6,8.31,-8.,6.92,Brick,57);
  Box(0,0,40.,8.59,-4.,.68,Sand,58);
  Box(0,0,40.2,8.73,3.45,3.71,White);Box(0,0,40.51,8.92,6.64,7.1,White);
  HipCap(0,0,20.42,4.56,7.08,9.67,16.3,Tile,52);
  for(double Sg:{-1.,1.}){
   Box(Sg*16.7,0,1.,1.04,8.,10.18,Brick,57);Box(Sg*16.7,0,1.2,1.19,10.18,10.47,Sand);
  }
  for(int Bay=-5;Bay<=5;++Bay){
   if(Bay==0)continue;
   const double X=Bay*3.49;
   Box(X,4.195,2.26,.16,.33,2.1,Pane);
   Box(X,4.178,1.83,.139,4.24,6.19,Pane);
   Box(X,4.32,2.19,.36,4.12,4.26,Sand);Box(X,4.32,2.19,.36,6.18,6.36,Sand);
   Box(X,4.29,.082,.089,4.24,6.18,White);
   Box(X,4.29,1.86,.091,5.41,5.52,White);
   for(double Sg:{-1.,1.}){
    Box(X+Sg*1.21,4.27,.28,.41,.38,2.17,Sand,58);
    Box(X+Sg*.95,4.26,.15,.23,4.24,6.2,Sand);
   }
   auto Arch=[&](int K,double R,double Y){return Pt(X+R*cos(K*PI/14.),Y,2.07+R*sin(K*PI/14.));};
   for(int K=0;K<14;K++){
    const auto Mid=Pt(X,4.26,2.07);
    Quad(Mid,Arch(K,1.13,4.26),Arch(K+1,1.13,4.26),Mid,Pane);
    Quad(Arch(K,1.08,4.48),Arch(K+1,1.08,4.48),Arch(K+1,1.37,4.48),Arch(K,1.37,4.48),K%2?Sand:0xf4d5a9);
   }
  }
  // Draw two framed end elevations, including the station name in raised enamel.
  for(double Sg:{-1.,1.}){
   for(int K=-1;K<=1;K++){
    const double Y=2.46*K;
    for(double Z:{.82,4.15}){
     Box(19.84*Sg,Y,.13,1.72,Z,Z+1.97,Pane);
     Box(19.93*Sg,Y,.31,1.98,Z-.11,Z+.025,Sand);
     Box(19.93*Sg,Y,.19,1.98,Z+1.93,Z+2.13,Sand);
     Box(19.95*Sg,Y,.08,.085,Z,Z+1.96,White);
     Box(19.95*Sg,Y,.08,1.81,Z+1.22,Z+1.31,White);
     for(double U:{-.86,.86})Box(19.94*Sg,Y+U,.16,.13,Z,Z+1.97,Sand);
    }
   }
   Box(20.145*Sg,0,.23,7.76,2.91,3.96,White);
   Box(20.265*Sg,0,.09,7.63,2.99,3.89,0x133142);
   // Seven scanlines per letter. Merge adjacent strokes into a single face.
   constexpr int Glyphs[10][7]={
    {17,27,21,21,17,17,17},{17,17,17,17,17,17,14},{14,4,4,4,4,4,14},
    {31,1,2,4,8,16,31},{31,16,16,30,16,16,31},{17,25,25,21,19,19,17},
    {30,17,17,30,17,17,30},{31,16,16,30,16,16,31},{30,17,17,30,20,18,17},
    {14,17,16,23,17,17,15}
   };
   for(int I0=0;I0<10;I0++)for(int Row=0;Row<7;Row++){
    const int Mask=Glyphs[I0][Row];
    for(int Col=0;Col<5;Col++){
     if(!(Mask&(16>>Col)))continue;
     const int First=Col;
     while(Col<4&&(Mask&(16>>(Col+1))))Col++;
     const double Y0=(I0*6+First-29.5)*(-.119)*Sg,Y1=(I0*6+Col+1.04-29.5)*(-.119)*Sg;
     const double Z1=3.8-.102*Row,Z0=Z1-.108,X=Sg*20.33;
     SetSurface(51);Quad(Pt(X,Y0,Z0),Pt(X,Y1,Z0),Pt(X,Y1,Z1),Pt(X,Y0,Z1),0xfff6dc);SetSurface(0);
    }
   }
  }
  Box(0,4.64,40.8,2.55,-5.,.175,0xd7c19b,58);
  Box(0,4.62,41.,2.66,.17,.255,0xe9dbc0);
  for(int K=-5;K<=5;++K){
   if(!K)continue;
   const double X=K*3.49;
   Box(X,4.34,.089,.093,.29,3.15,Timber);
   Box(X,4.35,2.19,.11,2.,2.12,Timber);
   Box(X,4.35,2.21,.104,.38,.67,Timber);
   for(double Sign:{-1.,1.}){
    Box(X+.66*Sign,4.34,.09,.11,.53,2.06,Timber);
    Beam(Pt(X,4.35,2.04),Pt(X+Sign*.74,4.35,2.87),.05,Timber);
   }
  }
  // A deep porch and an elevated clock visible from either approach.
  Box(0,2.23,5.63,6.18,-4.,9.36,Brick,57);
  Box(0,2.23,5.94,6.47,8.89,9.43,Sand);
  Box(0,5.36,3.22,.18,.13,3.67,Timber);Box(0,5.39,3.84,.19,4.41,7.95,Pane);
  for(int J=-1;J<=1;J++)Box(J*1.23,5.55,.15,.18,4.41,7.96,White);
  Box(0,5.53,.11,.11,.26,3.6,0x281e17);
  Box(0,5.56,3.29,.09,1.2,1.31,0x342823);
  Box(0,5.43,4.76,.68,3.62,4.17,Sand);
  HipCap(0,2.23,3.18,3.45,9.42,11.74,1.18,Tile,52);
  Box(0,2.23,3.08,3.08,10.72,14.55,Timber);
  for(int K=0;K<4;++K){
   auto Clock=[&](double Theta,double Radius,double Offset){
    const double U=sin(Theta)*Radius,Y=1.54+Offset;
    return Pt(K==0?U:K==1?Y:K==2?-U:-Y,2.23+(K==0?Y:K==1?-U:K==2?-Y:U),12.89+cos(Theta)*Radius);
   };
   for(int L=0;L<36;++L){
    const double A=L*PI/18.,B0=A+PI/18.;
    SetSurface(51);Quad(Clock(A,1.06,.05),Clock(B0,1.06,.05),Clock(0,0,.05),Clock(0,0,.05),0xfff4dc);SetSurface(0);
    Quad(Clock(A,1.06,.06),Clock(B0,1.06,.06),Clock(B0,1.18,.06),Clock(A,1.18,.06),0xd3a76b);
    if(L%3==0)Beam(Clock(A,.84,.082),Clock(A,1.,.082),.044,Steel);
   }
   Beam(Clock(0,0,.12),Clock(-1.,.59,.12),.081,Steel);
   Beam(Clock(0,0,.16),Clock(1.047,.81,.16),.061,Steel);
  }
  Box(0,2.23,3.72,3.72,14.43,14.78,Sand);
  HipCap(0,2.23,1.96,1.96,14.78,19.96,.005,0x4b635f,53);
  Beam(Pt(0,2.23,19.89),Pt(0,2.23,21.21),.083,0xc59358);
 }else{
  Box(0,0,17.1,8.,-5.,3.17,White);HipCap(0,0,8.94,4.44,3.16,6.91,6.16,0x796550,55);
  Box(5.56,0,1.11,1.06,4.,7.44,White);Box(5.56,0,1.39,1.29,7.38,7.74,0xe5e0cf);
  for(int J=-2;J<=2;++J){
   const double X=J*3.17;
   Box(X,4.015,1.44,.16,J==0?.05:.83,2.52,J==0?0x614636:0x304b51);
   for(double Sign:{-1.,1.})Box(X+.99*Sign,4.11,.55,.15,.83,2.54,0x38554e);
   Box(X,4.14,.078,.08,.83,2.52,White);Box(X,4.14,1.44,.08,1.55,1.62,White);
  }
 }
}
SetSurface(0);
