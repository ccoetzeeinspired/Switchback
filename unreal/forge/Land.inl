 // Cell-centre sample in the same metric frame as SurveyHeight. Leave
 // unmeasured land on the procedural palette beyond the edge of the pack.
 const FVector Middle=(A+B+D+E)*.25;
 int Habitat=-1;
 if(Survey&&Middle.X>=0.&&Middle.Y>=0.&&Middle.X<SurveyW*100.&&Middle.Y<SurveyH*100.){
  const int Col=FMath::Clamp(int(Middle.X*.01*SurveyCols/SurveyW),0,SurveyCols-1);
  const int Row=FMath::Clamp(int(Middle.Y*.01*SurveyRows/SurveyH),0,SurveyRows-1);
  Habitat=(*Survey)[Row*SurveyCols+Col]>>13;
 }
 const bool Wood=Habitat<0?(Grove>(A.Z<60000.?.38:-.52)&&A.Z<185000.):Habitat==1;
 const int32 SX=FMath::RoundToInt(A.X*.0025),SY=FMath::RoundToInt(A.Y*.0025);
 FRandomStream Rand(int32(uint32(SX)*73856093u ^ uint32(SY)*19349663u));
 const double Clearance=FMath::Min(FMath::Min(MapCells[N].Distance,MapCells[N+1].Distance),
   FMath::Min(MapCells[N+Span].Distance,MapCells[N+1+Span].Distance));
 const bool Pond=Habitat==4&&Normal.Z>.93&&Clearance>100.;
 int Material=Crag?2:6;
 uint32 Dye=Ice?0xdde7ec:Crag?0x827d75:Wood?0x586632:A.Z>185000.?0xa69870:0x97a84f;
 switch(Habitat){
  case 0: Dye=Crag?0x888078:A.Z>185000.?0xa09759:0x95a657;break;
  case 1: Dye=Crag?0x646951:0x496439;break;
  case 2: Material=5;Dye=0xa59d8d;break;
  case 3: Material=2;Dye=Crag?0x887d74:0xa99c89;break;
  case 4: Material=Pond?4:6;Dye=Pond?0x288697:0x677750;break;
  case 5: Dye=((SX/13+SY/24)&1)?0xbcb351:0x9da64c;break;
  case 6: Material=0;Dye=0xe1edf6;break;
  case 7: Dye=0x557961;break;
  default: break;
 }
 SetSurface(Material);
 Quad(A,B,D,E,Dye,Pond?1.:Shade);
 // Clearance is squared metres to the closest road branch. Site props
 // only on the four-metre core, independent of the current streaming tile.
 if(K<Half-Core||K>=Half+Core||J<Half-Core||J>=Half+Core||Clearance<144.)continue;
 if(Habitat==2&&Normal.Z>.94&&Clearance>324.&&SX%4==0&&SY%4==0&&Rand.FRand()<.71f){
  // WorldCover marks a settlement, not individual cadastral footprints.
  // Place pitched houses with a planted foundation on an aligned grid.
  SetSurface(0);
  const int Floors=Rand.RandRange(1,3);
  const FVector X(420,0,0),Y(0,520,0),Top=Middle+Up*(Floors*3.1);
  const uint32 Wall=Rand.FRand()<.5f?0xdacbb0:0xe9e4cc;
  const uint32 Tile=Rand.FRand()<.45f?0x605958:0xa85337;
  for(double S:{-1.,1.}){
   const FVector Side=Top+X*S,End=Top+Y*S;
   const FVector Drop=Up*(Floors*3.1+3.5);
   Quad(Side-Y-Drop,Side+Y-Drop,Side+Y,Side-Y,Wall,.94);
   Quad(End-X-Drop,End+X-Drop,End+X,End-X,Wall,.82);
   Quad(End-X,End+X,End+Up*2.,End+Up*2.,Wall,.82);
   const FVector Eave=Side+X*(.08*S)-Up*.13,RidgeLine=Top+Up*2.;
   Quad(Eave-Y*1.08,Eave+Y*1.08,RidgeLine+Y*1.08,RidgeLine-Y*1.08,Tile,.91+S*.08);
   for(int Level=0;Level<Floors;Level++)for(int Bay=-1;Bay<=1;Bay++){
    const FVector Window=Side+X*(S*.012)+Y*(Bay*.62)-Up*(Level*3.1+1.);
    const FVector Door=End+Y*(S*.012)+X*(Bay*.67)-Up*(Level*3.1+1.);
    const FVector Sill=Up*1.33;
    Quad(Window-Y*.14-Sill,Window+Y*.14-Sill,Window+Y*.14,Window-Y*.14,0x35505c);
    Quad(Door-X*.15-Sill,Door+X*.15-Sill,Door+X*.15,Door-X*.15,0x35505c);
   }
  }
 }
 if(Habitat==5&&Normal.Z>.9&&Clearance<6400.){
  // Follow the ground triangles exactly to keep furrows above sloping fields.
  SetSurface(3);
  for(double F:{.25,.75}){
   const FVector L=FMath::Lerp(A,B,F),M=FMath::Lerp(A,D,F),R=FMath::Lerp(E,D,F);
   const FVector Leaf=Up*(.32+.19*Rand.FRand())+Ring[0]*.17;
   Quad(L,M,M+Leaf,L+Leaf,0x758129,.8,1.4);
   Quad(M,R,R+Leaf,M+Leaf,0x758129,.8,1.4);
  }
 }
 if((Habitat==3||Habitat==0)&&Clearance<4900.&&Rand.FRand()<(Habitat==3?.23f:.035f)){
  SetSurface(2);
  const double Size=Rand.FRandRange(.27f,1.42f);
  const FVector Tip=Middle+(Up*.93+Ring[2]*.27)*Size;
  for(int F=0;F<6;F++){
   const FVector L=Middle+Ring[F]*Size,R=Middle+Ring[F+1]*Size;
   const FVector Left=L+Up*(Size*(.24+.07*(F%3))),Right=R+Up*(Size*(.24+.07*((F+1)%3)));
   Quad(L-Up*Size,R-Up*Size,Right,Left,0x8a8278,Shade);
   Quad(Left,Right,Tip,Tip,0xa69c88,Shade);
  }
 }
 if(Crag||!Wood||Rand.FRand()>(Habitat==1?.23:.15+.12*Grove))continue;
 const double H=Rand.FRandRange(6.f,16.f);
 const bool Broad=A.Z<60000.&&Grove<1.6;
 const FVector Root=FMath::Lerp(A,D,double(Rand.FRandRange(.18f,.82f)));
 // Reserve imported, coloured canopy meshes for trees along the verges.
 if(Clearance<900.&&Earth->PineIndices.Num()&&Earth->Pine.Num()<=1500&&Rand.FRand()<.44f){
  const double Angle=Rand.FRand()*6.283185,Co=cos(Angle),Si=sin(Angle);
  const double Scale=FMath::Min(H,10.)*100.;
  const int First=V.Num();
  for(int M=0;M<Earth->Pine.Num();M++){
   const FVector P=Earth->Pine[M];
   V.Add(Root-Up*.34+FVector(Co*P.X-Si*P.Y,Si*P.X+Co*P.Y,P.Z)*Scale);
   UV.Add(FVector2D(3,FMath::Square(P.Z)*1.4));
   const FColor Tint=Earth->PineColour[M];
   C.Add(FColor(Tint.R*Tint.R/255,Tint.G*Tint.G/255,Tint.B*Tint.B/255));
  }
  for(int M=0;M<Earth->PineIndices.Num();M+=3){
   const int I0=First+Earth->PineIndices[M],I1=First+Earth->PineIndices[M+1],I2=First+Earth->PineIndices[M+2];
   T.Append({I0,I1,I2,I2,I1,I0});
  }
 }else Fir(Root,H,H*(Broad?.32:.18),.8+Rand.FRand()*.4,Broad);
