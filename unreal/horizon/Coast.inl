// Between Base / Position and the terrain grid in Peninsula.inl.
// Projected metres. All seeds and wave phases derive from map coordinates.
// Hard budget: 19,600 sea cells + 3,969 glints + 3,600 foam + 2,600 granite.
{
 SetSurface(4);
 constexpr double Tide=-.55;
 constexpr int SeaHalf=70, SeaWidth=SeaHalf*2+1;
 const FVector2D SeaAnchor(FMath::GridSnap(Base.X,96.),FMath::GridSnap(Base.Y,96.));
 const double Choppiness=WeatherMode==2?1.32:WeatherMode==1?.59:1.;
 auto Salt=[](int X,int Y){
  uint32 H=uint32(X)*0x9e3779b1u+uint32(Y)*0x85ebca77u;
  H=(H^(H>>16))*0x7feb352du;
  H=(H^(H>>15))*0x846ca68bu;
  return int32((H^(H>>16))&0x7fffffffu);
 };
 auto BlendSea=[](uint32 A,uint32 B,double Weight){
  const double T0=FMath::Clamp(Weight,0.,1.);
  auto Channel=[&](int Shift){
   return uint32(FMath::Lerp(double((A>>Shift)&255),double((B>>Shift)&255),T0)+.5)<<Shift;
  };
  return Channel(16)|Channel(8)|Channel(0);
 };
 const uint32 Deep=SunMode==2?0x244864:SunMode==1?0x32627c:0x135b7b;
 const uint32 Shelf=SunMode==2?0x387284:SunMode==1?0x4b8f9c:0x168e9d;
 const uint32 Breaker=SunMode==2?0x50919a:SunMode==1?0x82b4ac:0x57b6b2;
 const uint32 Spindrift=SunMode==2?0x98bfd0:SunMode==1?0xffe6c8:0xe0f6ef;
 auto SwellAt=[&](FVector2D P){
  return Choppiness*(.108*sin(.092*P.X+.117*P.Y+.71*sin(P.Y*.028))
                     +.058*sin(.048*P.X-.144*P.Y)+.029*cos(.228*P.X+.077*P.Y));
 };
 // The inner lattice exactly matches the terrain cells, including the
 // low-lying samples lowered underwater when constructing the land mesh.
 struct FTidalSite {FVector2D XY; double Land,Wave,Near;};
 TArray<FTidalSite> Sites;
 Sites.Reserve(SeaWidth*SeaWidth);
 auto SeaAxis=[](int Index){
  const int K=FMath::Abs(Index);
  double R=K<=42?8.*K:K<=54?336.+24.*(K-42):
   K<=60?624.+96.*(K-54):K<=64?1200.+384.*(K-60):
   K<=68?2736.+1536.*(K-64):8880.+6144.*(K-68);
  return Index<0?-R:R;
 };
 for(int J=-SeaHalf;J<=SeaHalf;J++)for(int I=-SeaHalf;I<=SeaHalf;I++){
  const FVector2D P=SeaAnchor+FVector2D(SeaAxis(I),SeaAxis(J));
  const double Ht=Ground(P);
  Sites.Add({P,Ht<.25?-2.:Ht,Tide+SwellAt(P),Ht>=.25?1.:0.});
 }
 // Approximate distance to the coast by blurring a wet/dry mask. No sharp
 // colour seam where a land cover cell or the road chunk ends.
 TArray<double> Temp;
 Temp.SetNumUninitialized(Sites.Num());
 for(int Iter=0;Iter<3;Iter++){
  for(int K=0;K<Sites.Num();K++){
   int X=K%SeaWidth;
   Temp[K]=.4*Sites[K].Near+.2*(Sites[K-FMath::Min(X,2)].Near+Sites[K+FMath::Min(SeaWidth-1-X,2)].Near)
          +.1*(Sites[K-FMath::Min(X,6)].Near+Sites[K+FMath::Min(SeaWidth-1-X,6)].Near);
  }
  for(int K=0;K<Sites.Num();K++){
   int Y=K/SeaWidth;
   Sites[K].Near=.4*Temp[K]+.2*(Temp[K-FMath::Min(Y,2)*SeaWidth]+Temp[K+FMath::Min(SeaWidth-1-Y,2)*SeaWidth])
               +.1*(Temp[K-FMath::Min(Y,6)*SeaWidth]+Temp[K+FMath::Min(SeaWidth-1-Y,6)*SeaWidth]);
  }
 }
 struct FBreakLine {FVector2D A,B,Offshore;int Seed;};
 TArray<FBreakLine> Breaks;
 auto SeaVertex=[&](const FTidalSite& S){return Position(S.XY,S.Wave);};
 for(int J=0;J<SeaWidth-1;J++)for(int I=0;I<SeaWidth-1;I++){
  int K=J*SeaWidth+I;
  const auto& A=Sites[K];const auto& B=Sites[K+1];
  const auto& D=Sites[K+SeaWidth+1];const auto& E=Sites[K+SeaWidth];
  const double Proximity=(A.Near+B.Near+D.Near+E.Near)*.25;
  const double Curl=.5+.5*sin(.012*A.XY.X+.016*A.XY.Y+1.7*cos(.011*A.XY.Y));
  uint32 Tint=BlendSea(Deep,Shelf,.14+.18*Curl+2.2*Proximity);
  Tint=BlendSea(Tint,Breaker,(Proximity-.16)*2.7);
  Quad(SeaVertex(A),SeaVertex(B),SeaVertex(D),SeaVertex(E),Tint,1.+.11*(A.Wave+B.Wave-2*Tide),
       1.+.16*(D.Wave+E.Wave-A.Wave-B.Wave));
  if(B.XY.X-A.XY.X>8.1||E.XY.Y-A.XY.Y>8.1)continue;
  // Trace the two actual triangles of the terrain tile, interpolating the
  // height difference at each edge. This also handles diagonal peninsulas.
  auto Trace=[&](const FTidalSite& F,const FTidalSite& G,const FTidalSite& H,int Seed){
   FVector2D Endpoints[2],Wet=FVector2D::ZeroVector;
   int N=0,Count=0;
   auto Edge=[&](const FTidalSite& L,const FTidalSite& R){
    double HL=L.Land-L.Wave,HR=R.Land-R.Wave;
    if(HL<0){Wet+=L.XY;Count++;}
    if((HL<0)!=(HR<0)&&N<2)Endpoints[N++]=L.XY+(R.XY-L.XY)*(HL/(HL-HR));
   };
   Edge(F,G);Edge(G,H);Edge(H,F);
   if(N!=2||Count==0||FVector2D::DistSquared(Endpoints[0],Endpoints[1])<.035)return;
   const FVector2D Run=Endpoints[1]-Endpoints[0];
   FVector2D Out=FVector2D(-Run.Y,Run.X).GetSafeNormal();
   if(FVector2D::DotProduct(Out,Wet/double(Count)-Endpoints[0])<0)Out=-Out;
   Breaks.Add({Endpoints[0],Endpoints[1],Out,Seed});
  };
  const int Key=Salt(FMath::RoundToInt(A.XY.X),FMath::RoundToInt(A.XY.Y));
  Trace(A,B,D,Key);Trace(A,D,E,Key^0x56a1823);
 }
 // Sparse elongated tips on distant swells. Anchor each to a 72 m world cell
 // so distant sparkles stay in place even when the camera reverses direction.
 const int GX=FMath::FloorToInt(Base.X/72.),GY=FMath::FloorToInt(Base.Y/72.);
 for(int J=GY-31;J<=GY+31;J++)for(int I=GX-31;I<=GX+31;I++){
  FRandomStream Shine(Salt(I,J));
  if(Shine.FRand()>.54f)continue;
  const FVector2D P((I+Shine.FRand())*72.,(J+Shine.FRand())*72.);
  if(Ground(P)>.25)continue;
  const double Span=Shine.FRandRange(1.9f,10.f);
  const FVector2D Along(Span,-Span*.43),Across(.19,.4);
  auto Spark=[&](FVector2D XY){return Position(XY,Tide+.13+SwellAt(XY));};
  Quad(Spark(P-Along),Spark(P-Across),Spark(P+Along),Spark(P+Across),
       BlendSea(Shelf,Spindrift,Shine.FRandRange(.1f,.58f)));
 }
 int FoamLeft=3600;
 auto Froth=[&](FVector2D XY){return Position(XY,Tide+.085+SwellAt(XY));};
 for(const auto& Line:Breaks){
  if(FoamLeft<4)break;
  FRandomStream Surf(Line.Seed);
  const FVector2D Run=Line.B-Line.A,Out=Line.Offshore;
  const double EdgeWidth=Surf.FRandRange(.43f,1.33f)*Choppiness;
  Quad(Froth(Line.A-Out*.32),Froth(Line.B-Out*.32),Froth(Line.B+Out*EdgeWidth),
       Froth(Line.A+Out*EdgeWidth),Spindrift,.98,.77);
  FoamLeft--;
  for(int J=0;J<3;J++){
   const FVector2D P=Line.A+Run*Surf.FRandRange(.06f,.94f)+Out*Surf.FRandRange(1.6f,6.3f);
   const FVector2D Half=Run*Surf.FRandRange(.09f,.45f);
   Quad(Froth(P-Half),Froth(P-Out*.18),Froth(P+Half),Froth(P+Out*.28),Spindrift,Surf.FRandRange(.67f,.96f));
   FoamLeft--;
  }
 }
 SetSurface(2);
 int StoneLeft=2600;
 for(const auto& Line:Breaks){
  if(StoneLeft<13)break;
  FRandomStream Rock(Line.Seed^0x73c38a1);
  if(Rock.FRand()>.41f)continue;
  const FVector2D P=(Line.A+Line.B)*.5+Line.Offshore*Rock.FRandRange(1.7f,10.4f);
  double R=Rock.FRandRange(.54f,2.65f),Rise=Rock.FRandRange(.42f,1.18f)*R;
  bool OnRoad=false;
  for(int K=Start-580;K<Start+650;K+=12){
   if(FVector2D::DistSquared(Center(K),P)<225.){OnRoad=true;break;}
  }
  if(OnRoad||Ground(P)>0.)continue;
  const double Angle=Rock.FRandRange(0.f,6.28f);
  FVector Low[6],Rim[6];
  for(int J=0;J<6;J++){
   const double Phi=Angle+J*PI/3.;
   const FVector2D Axis=FVector2D(cos(Phi),.79*sin(Phi))*R*Rock.FRandRange(.83f,1.14f);
   Low[J]=Position(P+Axis,Tide-.63);
   Rim[J]=Position(P+Axis*.65,Tide+Rise*(.7+.12*cos(Phi)+Rock.FRandRange(-.12f,.12f)));
  }
  FVector Crown=Position(P+Line.Offshore*R*.17,Tide+Rise);
  for(int J=0;J<6;J++){
   int Next=(J+1)%6;
   Quad(Low[J],Low[Next],Rim[Next],Rim[J],0x776e64,.63+.10*cos(Angle+J*PI/3.),1.41);
   Quad(Rim[J],Rim[Next],Crown,Crown,0x958b7e,Rock.FRandRange(.81f,1.02f));
  }
  StoneLeft-=12;
 }
 // Both the yachts and gulls occupy fixed sea cells so their world positions
 // agree even when the moving road section gets replaced by the next mesh.
 SetSurface(0);
 const int BayX=FMath::FloorToInt(Base.X/420.),BayY=FMath::FloorToInt(Base.Y/420.);
 for(int J=BayY-4;J<=BayY+4;J++)for(int I=BayX-4;I<=BayX+4;I++){
  FRandomStream Fleet(Salt(I,J)^31281);
  if(Fleet.FRand()>.41f)continue;
  const FVector2D Mooring((I+.15+Fleet.FRand()*.7)*420.,(J+.15+Fleet.FRand()*.7)*420.);
  if(Ground(Mooring)>-.8||Ground(Mooring+FVector2D(26,0))>0||
     Ground(Mooring-FVector2D(26,0))>0||Ground(Mooring+FVector2D(0,26))>0||
     Ground(Mooring-FVector2D(0,26))>0)continue;
  const double Heel=Fleet.FRandRange(-.6f,.6f);
  const FVector2D Bow(cos(Heel),sin(Heel)),Port(-Bow.Y,Bow.X);
  auto Rig=[&](double X,double Y,double Z){return Position(Mooring+Bow*X+Port*(Y+.12*Z),Tide+Z);};
  const uint32 Livery=Fleet.FRand()<.48f?0xb63f23:0x244969;
  for(int H:{-1,1}){
   Quad(Rig(-5,1.45*H,-.42),Rig(5.6,0,-.42),Rig(6.3,0,1.4),Rig(-5.5,1.7*H,1.15),Livery);
   Quad(Rig(-5.5,1.7*H,1.15),Rig(6.3,0,1.4),Rig(6.3,0,1.72),Rig(-5.5,1.7*H,1.46),0xfef8e7);
  }
  Quad(Rig(-5.5,-1.7,1.46),Rig(6.3,0,1.72),Rig(-5.5,1.7,1.46),Rig(-5.5,1.7,1.46),0x967153);
  Quad(Rig(-4.9,1.2,2.3),Rig(0,0,2.3),Rig(0,0,16.7),Rig(-.45,.06,16.5),0xf9f7e8);
  Quad(Rig(.45,0,2),Rig(5.8,0,1.9),Rig(.42,0,14.2),Rig(.42,0,14.2),0xdde6eb);
  Quad(Rig(-4.9,1.2,2.3),Rig(0,0,2.3),Rig(0,0,1.8),Rig(-4.9,1.2,1.8),Livery);
 }
 SetSurface(8);
 for(int J=GY-5;J<=GY+5;J++)for(int I=GX-5;I<=GX+5;I++){
  FRandomStream Flock(Salt(I,J)^68911);
  if(Flock.FRand()>.14f)continue;
  const FVector2D Roost((I+.5)*72.,(J+.5)*72.);
  if(Ground(Roost)>.1)continue;
  const double Alt=Flock.FRandRange(32.f,124.f);
  const int Count=Flock.RandRange(2,5);
  for(int G=0;G<Count;G++){
   const FVector2D Nest=Roost+FVector2D(G*4.,Flock.FRandRange(-6.f,6.f));
   const double Z0=Alt+Flock.FRandRange(-3.f,3.f),Angle=Flock.FRandRange(-.46f,.46f);
   const FVector2D Flight(cos(Angle),sin(Angle)),AcrossWing(-Flight.Y,Flight.X);
   auto Gull=[&](double X,double Y,double Z){return Position(Nest+Flight*X+AcrossWing*Y,Z0+Z);};
   Quad(Gull(-.41,0,0),Gull(.25,0,-.071),Gull(.36,0,.014),Gull(.13,0,.096),0xf7f8f1);
   Quad(Gull(-.37,-.12,0),Gull(.32,0,0),Gull(-.37,.12,0),Gull(-.37,.12,0),0xe8e9ea);
   for(int H:{-1,1}){
    auto Feather=[&](FVector A,FVector B,FVector D,FVector E,double RootM,double TipM,uint32 Shade){
     Quad(A,B,D,E,Shade);
     const int Last=UV.Num()-4;
     UV[Last].Y=UV[Last+1].Y=RootM*H;
     UV[Last+2].Y=UV[Last+3].Y=TipM*H;
    };
    Feather(Gull(-.19,0,0),Gull(.15,0,0),Gull(.21,H*.43,.14),Gull(-.04,H*.43,.14),0,.43,0xdce1e9);
    Feather(Gull(-.04,H*.43,.14),Gull(.21,H*.43,.14),Gull(-.19,H*.94,-.018),Gull(-.19,H*.94,-.018),.43,.94,0x303b44);
   }
  }
 }
 SetSurface(0);
}
